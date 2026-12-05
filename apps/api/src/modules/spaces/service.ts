import type { MemberRole, Prisma } from '@prisma/client';
import type { z } from 'zod';
import type { Space, SpaceMember } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { badRequest, conflict, forbidden, notFound } from '../../lib/http.js';
import { BOROUGH_ACCENT } from '../../lib/constants.js';
import { toSpaceMini, toUserMini, userMiniSelect } from '../../lib/dto.js';
import type { Viewer } from '../../lib/viewer.js';
import { notify } from '../notifications/service.js';
import { awardClubOfficer } from '../badges/service.js';
import {
  GROUP_ROLES,
  MODERATOR_ROLES,
  OFFICER_ROLES,
  PAGE_ROLES,
  ROLE_RANK,
  loadSpace,
  serializeSpaces,
  spaceFullSelect,
  toSpace,
  type Membership,
} from './access.js';
import type { addMemberBody, createBody, listQuery, updateBody, updateMemberBody } from './schemas.js';

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'space'
  );
}

async function uniqueSlug(name: string) {
  const base = slugify(name);
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    if (!(await prisma.space.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

async function campusIdFor(code: string | null | undefined) {
  if (code === undefined) return undefined;
  if (code === null || code === '') return null;
  const campus = await prisma.campus.findUnique({ where: { code }, select: { id: true, borough: true } });
  if (!campus) throw badRequest('VALIDATION_ERROR', `Unknown campus code "${code}".`);
  return campus.id;
}

async function refresh(slug: string, viewer: Viewer): Promise<Space> {
  const { row, membership } = await loadSpace(slug, viewer);
  return toSpace(row, membership, viewer);
}

export async function list(viewer: Viewer, q: z.infer<typeof listQuery>): Promise<Space[]> {
  const where: Prisma.SpaceWhereInput = {
    ...(q.type ? { type: q.type } : {}),
    ...(q.forum ? { forumMode: q.forum === 'true' } : {}),
    ...(q.campus ? { campus: { code: q.campus } } : {}),
    ...(q.category ? { category: { equals: q.category, mode: 'insensitive' } } : {}),
    ...(q.q
      ? {
          OR: [
            { name: { contains: q.q, mode: 'insensitive' } },
            { description: { contains: q.q, mode: 'insensitive' } },
            { courseCode: { contains: q.q, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(q.mine === 'true' ? { members: { some: { userId: viewer.id } } } : {}),
  };
  const rows = await prisma.space.findMany({
    where,
    select: spaceFullSelect,
    orderBy: [{ verified: 'desc' }, { members: { _count: 'desc' } }, { name: 'asc' }],
    take: q.limit,
  });
  return serializeSpaces(rows, viewer);
}

export async function get(slug: string, viewer: Viewer): Promise<Space> {
  return refresh(slug, viewer);
}

export async function create(viewer: Viewer, input: z.infer<typeof createBody>): Promise<Space> {
  const campusId = await campusIdFor(input.campusCode);
  let borough: string | undefined;
  if (campusId) borough = (await prisma.campus.findUnique({ where: { id: campusId }, select: { borough: true } }))?.borough;

  const isPage = input.type === 'PAGE';
  const forumMode = !isPage && !!input.forumMode;
  const slug = await uniqueSlug(input.name);

  await prisma.space.create({
    data: {
      type: input.type,
      name: input.name,
      slug,
      description: input.description ?? '',
      campusId: campusId ?? null,
      category: input.category ?? null,
      courseCode: input.courseCode ?? null,
      forumMode,
      allowAnonymous: forumMode && !!input.allowAnonymous,
      // Pages and forums are always public and open.
      visibility: isPage || forumMode ? 'PUBLIC' : (input.visibility ?? 'PUBLIC'),
      joinPolicy: isPage || forumMode ? 'OPEN' : (input.joinPolicy ?? 'OPEN'),
      accent: input.accent ?? (borough ? BOROUGH_ACCENT[borough] : undefined) ?? '#1C3FAA',
      avatarUrl: input.avatarUrl ?? null,
      bannerUrl: input.bannerUrl ?? null,
      createdById: viewer.id,
      members: { create: { userId: viewer.id, role: 'OWNER', status: 'ACTIVE' } },
    },
  });
  return refresh(slug, viewer);
}

export async function update(slug: string, viewer: Viewer, input: z.infer<typeof updateBody>): Promise<Space> {
  const { row, perms } = await loadSpace(slug, viewer);
  if (!perms.canManage) throw forbidden('Only owners and admins can edit this space.');
  const isPage = row.type === 'PAGE';
  const forumMode = input.forumMode ?? row.forumMode;
  await prisma.space.update({
    where: { id: row.id },
    data: {
      name: input.name,
      description: input.description,
      campusId: await campusIdFor(input.campusCode),
      category: input.category,
      courseCode: input.courseCode,
      accent: input.accent,
      avatarUrl: input.avatarUrl,
      bannerUrl: input.bannerUrl,
      ...(isPage
        ? {}
        : {
            forumMode,
            allowAnonymous: input.allowAnonymous === undefined ? undefined : forumMode && input.allowAnonymous,
            visibility: forumMode ? 'PUBLIC' : input.visibility,
            joinPolicy: forumMode ? 'OPEN' : input.joinPolicy,
          }),
    },
  });
  return refresh(slug, viewer);
}

async function notifyModerators(spaceId: string, payload: Parameters<typeof notify>[2]) {
  const mods = await prisma.spaceMember.findMany({
    where: { spaceId, status: 'ACTIVE', role: { in: MODERATOR_ROLES } },
    select: { userId: true },
  });
  await Promise.all(mods.map((m) => notify(m.userId, 'SPACE_JOIN_REQUEST', payload)));
}

/** Follow a page, join an open group, or request to join a request-only group. */
export async function join(slug: string, viewer: Viewer, opts: { followOnly?: boolean } = {}): Promise<Space> {
  const { row, membership } = await loadSpace(slug, viewer);
  if (opts.followOnly && row.type !== 'PAGE') throw badRequest('VALIDATION_ERROR', 'Only pages can be followed. Join groups instead.');
  if (membership) return refresh(slug, viewer); // already in or pending: idempotent

  if (row.type === 'PAGE') {
    await prisma.spaceMember.create({ data: { spaceId: row.id, userId: viewer.id, role: 'FOLLOWER', status: 'ACTIVE' } });
  } else if (row.joinPolicy === 'OPEN') {
    await prisma.spaceMember.create({ data: { spaceId: row.id, userId: viewer.id, role: 'MEMBER', status: 'ACTIVE' } });
  } else if (row.joinPolicy === 'REQUEST') {
    await prisma.spaceMember.create({ data: { spaceId: row.id, userId: viewer.id, role: 'MEMBER', status: 'PENDING' } });
    const actor = await prisma.user.findUniqueOrThrow({ where: { id: viewer.id }, select: userMiniSelect });
    await notifyModerators(row.id, {
      message: `${actor.displayName} asked to join ${row.name}`,
      link: `/s/${row.slug}/members?status=PENDING`,
      actor: toUserMini(actor),
      space: toSpaceMini(row),
    });
  } else {
    throw forbidden('This group is invite-only. Ask a moderator to add you.');
  }
  return refresh(slug, viewer);
}

export async function leave(slug: string, viewer: Viewer): Promise<Space> {
  const { row, membership } = await loadSpace(slug, viewer);
  if (!membership) return refresh(slug, viewer);
  if (membership.role === 'OWNER') {
    const owners = await prisma.spaceMember.count({ where: { spaceId: row.id, role: 'OWNER', status: 'ACTIVE' } });
    if (owners <= 1) throw forbidden('You are the only owner. Make someone else an owner before leaving.');
  }
  await prisma.spaceMember.delete({ where: { spaceId_userId: { spaceId: row.id, userId: viewer.id } } });
  return refresh(slug, viewer);
}

const memberInclude = { user: { select: userMiniSelect } } satisfies Prisma.SpaceMemberInclude;

function toMember(m: Prisma.SpaceMemberGetPayload<{ include: typeof memberInclude }>): SpaceMember {
  return { user: toUserMini(m.user), role: m.role, status: m.status, joinedAt: m.joinedAt.toISOString() };
}

export async function members(slug: string, viewer: Viewer, status: 'ACTIVE' | 'PENDING'): Promise<SpaceMember[]> {
  const { row, perms } = await loadSpace(slug, viewer);
  if (!perms.canView) throw forbidden('Members of this private group are only visible to members.');
  if (status === 'PENDING' && !perms.canModerate) throw forbidden('Only moderators can see join requests.');
  const rows = await prisma.spaceMember.findMany({
    where: { spaceId: row.id, status },
    include: memberInclude,
    orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
    take: 500,
  });
  return rows.map(toMember);
}

function validRoleFor(type: 'PAGE' | 'GROUP', role: MemberRole) {
  return (type === 'PAGE' ? PAGE_ROLES : GROUP_ROLES).includes(role);
}

async function afterRoleChange(userId: string, role: MemberRole, previous: MemberRole | null, space: { name: string; slug: string }) {
  if (OFFICER_ROLES.includes(role) && role !== previous) {
    await awardClubOfficer(userId);
    await notify(userId, 'SPACE_ROLE_CHANGED', {
      message: `You are now ${role.toLowerCase()} of ${space.name}`,
      link: `/s/${space.slug}`,
    });
  }
}

/** Moderators add someone by username (how INVITE groups grow). Also approves a pending request. */
export async function addMember(slug: string, viewer: Viewer, input: z.infer<typeof addMemberBody>): Promise<SpaceMember> {
  const { row, perms, membership } = await loadSpace(slug, viewer);
  if (!perms.canModerate) throw forbidden('Only moderators can add members.');
  const target = await prisma.user.findUnique({ where: { username: input.username }, select: { id: true, emailVerified: true } });
  if (!target?.emailVerified) throw notFound('Student');

  const defaultRole: MemberRole = row.type === 'PAGE' ? 'FOLLOWER' : 'MEMBER';
  const role = (input.role ?? defaultRole) as MemberRole;
  if (!validRoleFor(row.type, role)) throw badRequest('VALIDATION_ERROR', `${role} is not a valid role for a ${row.type.toLowerCase()}.`);
  if (role !== defaultRole && !perms.canManage) throw forbidden('Only owners and admins can assign roles.');
  if (membership && ROLE_RANK[role] < ROLE_RANK[membership.role] && viewer.role !== 'ADMIN') {
    throw forbidden('You cannot grant a role above your own.');
  }

  const existing = await prisma.spaceMember.findUnique({ where: { spaceId_userId: { spaceId: row.id, userId: target.id } } });
  if (existing?.status === 'ACTIVE' && existing.role === role) throw conflict('CONFLICT', 'Already a member.');

  const saved = await prisma.spaceMember.upsert({
    where: { spaceId_userId: { spaceId: row.id, userId: target.id } },
    create: { spaceId: row.id, userId: target.id, role, status: 'ACTIVE' },
    update: { status: 'ACTIVE', role },
    include: memberInclude,
  });

  const actor = await prisma.user.findUniqueOrThrow({ where: { id: viewer.id }, select: userMiniSelect });
  await notify(target.id, existing?.status === 'PENDING' ? 'SPACE_JOIN_APPROVED' : 'SPACE_ADDED', {
    message:
      existing?.status === 'PENDING'
        ? `Your request to join ${row.name} was approved`
        : `${actor.displayName} added you to ${row.name}`,
    link: `/s/${row.slug}`,
    actor: toUserMini(actor),
    space: toSpaceMini(row),
  });
  await afterRoleChange(target.id, role, existing?.role ?? null, row);
  return toMember(saved);
}

/** Approve a pending request ({ status: 'ACTIVE' }) and/or change a role ({ role }). */
export async function updateMember(
  slug: string,
  targetUserId: string,
  viewer: Viewer,
  input: z.infer<typeof updateMemberBody>,
): Promise<SpaceMember> {
  const { row, perms, membership } = await loadSpace(slug, viewer);
  const target = await prisma.spaceMember.findUnique({ where: { spaceId_userId: { spaceId: row.id, userId: targetUserId } } });
  if (!target) throw notFound('Member');

  const data: Prisma.SpaceMemberUpdateInput = {};
  let approved = false;

  if (input.status === 'ACTIVE' && target.status === 'PENDING') {
    if (!perms.canModerate) throw forbidden('Only moderators can approve requests.');
    data.status = 'ACTIVE';
    approved = true;
  }

  if (input.role && input.role !== target.role) {
    if (!perms.canManage) throw forbidden('Only owners and admins can change roles.');
    if (!validRoleFor(row.type, input.role)) {
      throw badRequest('VALIDATION_ERROR', `${input.role} is not a valid role for a ${row.type.toLowerCase()}.`);
    }
    const myRank = viewer.role === 'ADMIN' ? -1 : ROLE_RANK[(membership as NonNullable<Membership>).role];
    if (ROLE_RANK[target.role] <= myRank && target.userId !== viewer.id) throw forbidden('You cannot change the role of someone at or above your level.');
    if (ROLE_RANK[input.role] < myRank) throw forbidden('You cannot grant a role above your own.');
    if (target.role === 'OWNER') {
      const owners = await prisma.spaceMember.count({ where: { spaceId: row.id, role: 'OWNER', status: 'ACTIVE' } });
      if (owners <= 1) throw forbidden('A space needs at least one owner.');
    }
    data.role = input.role;
  }

  const saved = await prisma.spaceMember.update({
    where: { id: target.id },
    data,
    include: memberInclude,
  });

  if (approved) {
    await notify(targetUserId, 'SPACE_JOIN_APPROVED', {
      message: `Your request to join ${row.name} was approved`,
      link: `/s/${row.slug}`,
      space: toSpaceMini(row),
    });
  }
  if (data.role) await afterRoleChange(targetUserId, saved.role, target.role, row);
  return toMember(saved);
}

/** Remove a member or decline a pending request. */
export async function removeMember(slug: string, targetUserId: string, viewer: Viewer) {
  if (targetUserId === viewer.id) {
    await leave(slug, viewer);
    return { ok: true };
  }
  const { row, perms, membership } = await loadSpace(slug, viewer);
  if (!perms.canModerate) throw forbidden('Only moderators can remove members.');
  const target = await prisma.spaceMember.findUnique({ where: { spaceId_userId: { spaceId: row.id, userId: targetUserId } } });
  if (!target) throw notFound('Member');
  const myRank = viewer.role === 'ADMIN' ? -1 : ROLE_RANK[(membership as NonNullable<Membership>).role];
  if (ROLE_RANK[target.role] <= myRank) throw forbidden('You cannot remove someone at or above your level.');
  await prisma.spaceMember.delete({ where: { id: target.id } });
  return { ok: true };
}

