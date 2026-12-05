/**
 * Space permissions. One place that decides who can view, post, moderate and manage.
 *
 * Pages:  join = FOLLOWER. Only OWNER / ADMIN / EDITOR post (as the page) and create events.
 * Groups: OPEN (instant), REQUEST (pending until a moderator approves), INVITE (moderator adds).
 *         Members post. OWNER / ADMIN / MODERATOR moderate and create events.
 * Forums: public OPEN groups with forumMode. Posting auto-joins. No events.
 * Private groups: posts, events and members are visible to ACTIVE members only.
 */
import type { MemberRole, MemberStatus, Prisma } from '@prisma/client';
import type { Space, SpacePermissions } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { notFound } from '../../lib/http.js';
import { asAccent, spaceMiniSelect, toSpaceMini } from '../../lib/dto.js';
import type { Viewer } from '../../lib/viewer.js';

export type Membership = { role: MemberRole; status: MemberStatus } | null;

export const MODERATOR_ROLES: MemberRole[] = ['OWNER', 'ADMIN', 'MODERATOR'];
export const MANAGER_ROLES: MemberRole[] = ['OWNER', 'ADMIN'];
export const PAGE_POSTER_ROLES: MemberRole[] = ['OWNER', 'ADMIN', 'EDITOR'];
export const OFFICER_ROLES: MemberRole[] = ['ADMIN', 'EDITOR', 'MODERATOR'];
export const PAGE_ROLES: MemberRole[] = ['OWNER', 'ADMIN', 'EDITOR', 'FOLLOWER'];
export const GROUP_ROLES: MemberRole[] = ['OWNER', 'ADMIN', 'MODERATOR', 'MEMBER'];

export const ROLE_RANK: Record<MemberRole, number> = {
  OWNER: 0,
  ADMIN: 1,
  EDITOR: 2,
  MODERATOR: 2,
  MEMBER: 3,
  FOLLOWER: 3,
};

export const spaceFullSelect = {
  ...spaceMiniSelect,
  description: true,
  category: true,
  courseCode: true,
  visibility: true,
  joinPolicy: true,
  allowAnonymous: true,
  bannerUrl: true,
  createdAt: true,
  _count: { select: { members: { where: { status: 'ACTIVE' } } } },
} satisfies Prisma.SpaceSelect;

export type SpaceRow = Prisma.SpaceGetPayload<{ select: typeof spaceFullSelect }>;

type SpaceRules = Pick<SpaceRow, 'type' | 'forumMode' | 'allowAnonymous' | 'visibility' | 'joinPolicy'>;

export function computePermissions(space: SpaceRules, m: Membership, viewer: Viewer): SpacePermissions {
  const isPlatformAdmin = viewer.role === 'ADMIN';
  const active = m?.status === 'ACTIVE';
  const role = active ? m!.role : null;
  const has = (roles: MemberRole[]) => !!role && roles.includes(role);

  const canView = space.visibility === 'PUBLIC' || active || isPlatformAdmin;
  const canModerate = isPlatformAdmin || has(MODERATOR_ROLES);
  const canManage = isPlatformAdmin || has(MANAGER_ROLES);

  let canPost: boolean;
  if (space.type === 'PAGE') canPost = has(PAGE_POSTER_ROLES);
  else if (active) canPost = role !== 'FOLLOWER';
  else canPost = space.forumMode && space.joinPolicy === 'OPEN' && space.visibility === 'PUBLIC' && !m; // forums auto-join

  const canCreateEvents = !space.forumMode && (space.type === 'PAGE' ? has(PAGE_POSTER_ROLES) : has(MODERATOR_ROLES));

  let joinAction: SpacePermissions['joinAction'] = 'NONE';
  if (!m) {
    if (space.type === 'PAGE') joinAction = 'FOLLOW';
    else if (space.joinPolicy === 'OPEN') joinAction = 'JOIN';
    else if (space.joinPolicy === 'REQUEST') joinAction = 'REQUEST';
  }

  return {
    canView,
    canPost,
    canPostAnonymously: canPost && space.forumMode && space.allowAnonymous,
    canModerate,
    canManage,
    canCreateEvents: canCreateEvents || (isPlatformAdmin && !space.forumMode),
    joinAction,
  };
}

/** The viewer's memberships for a set of spaces (one query). */
export async function membershipsFor(viewerId: string, spaceIds: string[]): Promise<Map<string, Membership>> {
  const rows = spaceIds.length
    ? await prisma.spaceMember.findMany({
        where: { userId: viewerId, spaceId: { in: spaceIds } },
        select: { spaceId: true, role: true, status: true },
      })
    : [];
  return new Map(rows.map((r) => [r.spaceId, { role: r.role, status: r.status }]));
}

export function toSpace(row: SpaceRow, m: Membership, viewer: Viewer): Space {
  return {
    ...toSpaceMini(row),
    description: row.description,
    category: row.category,
    courseCode: row.courseCode,
    visibility: row.visibility,
    joinPolicy: row.joinPolicy,
    allowAnonymous: row.allowAnonymous,
    bannerUrl: row.bannerUrl,
    createdAt: row.createdAt.toISOString(),
    accent: asAccent(row.accent),
    memberCount: row._count.members,
    membership: m,
    permissions: computePermissions(row, m, viewer),
  };
}

export async function serializeSpaces(rows: SpaceRow[], viewer: Viewer): Promise<Space[]> {
  const ms = await membershipsFor(viewer.id, rows.map((r) => r.id));
  return rows.map((r) => toSpace(r, ms.get(r.id) ?? null, viewer));
}

/** Load a space with the viewer's membership and permissions, or 404. */
export async function loadSpace(slug: string, viewer: Viewer) {
  const row = await prisma.space.findUnique({ where: { slug }, select: { ...spaceFullSelect, campusId: true } });
  if (!row) throw notFound('Space');
  const m = (await membershipsFor(viewer.id, [row.id])).get(row.id) ?? null;
  return { row, membership: m, perms: computePermissions(row, m, viewer) };
}

/** Prisma filter: spaces whose content the viewer may see. */
export function viewableSpaceWhere(viewer: Viewer): Prisma.SpaceWhereInput {
  if (viewer.role === 'ADMIN') return {};
  return { OR: [{ visibility: 'PUBLIC' }, { members: { some: { userId: viewer.id, status: 'ACTIVE' } } }] };
}
