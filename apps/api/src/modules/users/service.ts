import type { Prisma } from '@prisma/client';
import type { z } from 'zod';
import type { AttendedEvent, Me, Page, Post, Profile, StudentCard, Suggestions, UserBadge, UserMini, UserSpace } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { badRequest, conflict, forbidden, notFound } from '../../lib/http.js';
import { RESERVED_USERNAMES, isMinorBirthYear } from '../../lib/constants.js';
import {
  asTheme,
  badgeSelect,
  eventMiniSelect,
  spaceMiniSelect,
  toBadge,
  toEventMini,
  toSpaceMini,
  toUserMini,
  userMiniSelect,
} from '../../lib/dto.js';
import { RelationshipLoader, adultWhere, canSeeFull, visibleProfileWhere, type Viewer } from '../../lib/viewer.js';
import { listUserBadges, pinnedBadges } from '../badges/service.js';
import { unreadCount } from '../notifications/service.js';
import { noteBlock } from '../notes/service.js';
import { listProfilePosts } from '../posts/service.js';
import { list as listEvents } from '../events/service.js';
import { serializeSpaces, spaceFullSelect } from '../spaces/access.js';
import { buildCard, cardUserSelect, visibleSpacesOf } from './card.js';
import type { updateMeBody } from './schemas.js';

// ─── Me ─────────────────────────────────────────────────────────────────

export async function buildMe(userId: string): Promise<Me> {
  const u = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { campus: { select: { code: true, name: true, shortName: true, borough: true, type: true } } },
  });
  return {
    ...toUserMini(u),
    email: u.email,
    emailVerified: u.emailVerified,
    role: u.role,
    birthYear: u.birthYear,
    isMinor: isMinorBirthYear(u.birthYear),
    bio: u.bio,
    bannerUrl: u.bannerUrl,
    major: u.major,
    classYear: u.classYear,
    interests: u.interests,
    theme: asTheme(u.theme),
    visibility: u.visibility,
    wallPolicy: u.wallPolicy,
    serial: u.serial,
    onboarded: u.onboarded,
    memberSince: u.createdAt.toISOString(),
    unreadNotifications: await unreadCount(u.id),
  };
}

export async function updateMe(viewer: Viewer, input: z.infer<typeof updateMeBody>): Promise<Me> {
  const data: Prisma.UserUpdateInput = {
    displayName: input.displayName,
    pronouns: input.pronouns,
    bio: input.bio,
    avatarUrl: input.avatarUrl,
    bannerUrl: input.bannerUrl,
    major: input.major,
    classYear: input.classYear,
    interests: input.interests ? [...new Set(input.interests)] : undefined,
    theme: input.theme,
    visibility: input.visibility,
    wallPolicy: input.wallPolicy,
    onboarded: input.onboarded,
  };
  if (input.username) {
    if (RESERVED_USERNAMES.has(input.username)) throw badRequest('USERNAME_RESERVED', 'That username is reserved.');
    const taken = await prisma.user.findUnique({ where: { username: input.username }, select: { id: true } });
    if (taken && taken.id !== viewer.id) throw conflict('USERNAME_TAKEN', 'That username is taken.');
    data.username = input.username;
  }
  if (input.campusCode !== undefined) {
    if (input.campusCode === null) data.campus = { disconnect: true };
    else {
      const campus = await prisma.campus.findUnique({ where: { code: input.campusCode }, select: { id: true } });
      if (!campus) throw badRequest('VALIDATION_ERROR', `Unknown campus code "${input.campusCode}".`);
      data.campus = { connect: { id: campus.id } };
    }
  }
  await prisma.user.update({ where: { id: viewer.id }, data });
  return buildMe(viewer.id);
}

// ─── Profiles ───────────────────────────────────────────────────────────

const profileSelect = {
  ...cardUserSelect,
  bio: true,
  bannerUrl: true,
  wallPolicy: true,
  emailVerified: true,
} satisfies Prisma.UserSelect;

async function loadUser(username: string) {
  const u = await prisma.user.findUnique({ where: { username }, select: profileSelect });
  if (!u?.emailVerified) throw notFound('Student');
  return u;
}

/** Load a user and require that the viewer can see the full profile. */
async function loadVisibleUser(username: string, viewer: Viewer) {
  const u = await loadUser(username);
  const rel = new RelationshipLoader(viewer.id);
  await rel.load();
  if (!canSeeFull(viewer, u, rel.connected)) throw forbidden('This profile is only visible to some students.');
  return { u, rel };
}

export async function getProfile(username: string, viewer: Viewer): Promise<Profile> {
  const u = await loadUser(username);
  const rel = new RelationshipLoader(viewer.id);
  await rel.load();
  const relationship = await rel.relationship(u.id);
  if (!canSeeFull(viewer, u, rel.connected)) {
    return { restricted: true, reason: u.visibility, user: toUserMini(u), relationship };
  }
  const [pins, connections, badges, eventsAttended, spaces] = await Promise.all([
    pinnedBadges(u.id),
    prisma.connection.count({ where: { status: 'ACCEPTED', OR: [{ requesterId: u.id }, { addresseeId: u.id }] } }),
    prisma.userBadge.count({ where: { userId: u.id } }),
    prisma.eventCheckin.count({ where: { userId: u.id } }),
    visibleSpacesOf(u.id, viewer).then((s) => s.length),
  ]);
  return {
    restricted: false,
    user: toUserMini(u),
    bio: u.bio,
    bannerUrl: u.bannerUrl,
    major: u.major,
    classYear: u.classYear,
    interests: u.interests,
    theme: asTheme(u.theme),
    serial: u.serial,
    memberSince: u.createdAt.toISOString(),
    wallPolicy: u.wallPolicy,
    canLeaveNote: noteBlock(u, viewer, rel.connected) === null,
    pinnedBadges: pins,
    counts: { connections, badges, eventsAttended, spaces },
    relationship,
  };
}

export async function getCard(username: string, viewer: Viewer): Promise<StudentCard> {
  const u = await loadUser(username);
  return buildCard(u, viewer, new RelationshipLoader(viewer.id));
}

export async function userPosts(username: string, viewer: Viewer, before: string | undefined, limit: number): Promise<Page<Post>> {
  const { u } = await loadVisibleUser(username, viewer);
  return listProfilePosts(u.id, viewer, before, limit);
}

export async function userBadges(username: string, viewer: Viewer): Promise<UserBadge[]> {
  const { u } = await loadVisibleUser(username, viewer);
  return listUserBadges(u.id);
}

export async function userSpaces(username: string, viewer: Viewer): Promise<UserSpace[]> {
  const { u } = await loadVisibleUser(username, viewer);
  return visibleSpacesOf(u.id, viewer);
}

export async function eventsAttended(username: string, viewer: Viewer): Promise<AttendedEvent[]> {
  const { u } = await loadVisibleUser(username, viewer);
  const rows = await prisma.eventCheckin.findMany({
    where: {
      userId: u.id,
      ...(u.id === viewer.id || viewer.role === 'ADMIN'
        ? {}
        : { event: { space: { OR: [{ visibility: 'PUBLIC' }, { members: { some: { userId: viewer.id, status: 'ACTIVE' } } }] } } }),
    },
    select: {
      checkedInAt: true,
      event: { select: { ...eventMiniSelect, space: { select: spaceMiniSelect }, badge: { select: badgeSelect } } },
    },
    orderBy: { checkedInAt: 'desc' },
    take: 200,
  });
  return rows.map((r) => ({
    event: toEventMini(r.event),
    space: toSpaceMini(r.event.space),
    badge: toBadge(r.event.badge),
    checkedInAt: r.checkedInAt.toISOString(),
  }));
}

export async function userConnections(username: string, viewer: Viewer): Promise<UserMini[]> {
  const { u } = await loadVisibleUser(username, viewer);
  const rows = await prisma.connection.findMany({
    where: { status: 'ACCEPTED', OR: [{ requesterId: u.id }, { addresseeId: u.id }] },
    select: { requester: { select: userMiniSelect }, addressee: { select: userMiniSelect } },
    orderBy: { respondedAt: 'desc' },
    take: 500,
  });
  return rows.map((r) => toUserMini(r.requester.id === u.id ? r.addressee : r.requester));
}

// ─── Onboarding suggestions ─────────────────────────────────────────────

export async function suggestions(viewer: Viewer): Promise<Suggestions> {
  const meRow = await prisma.user.findUniqueOrThrow({ where: { id: viewer.id }, select: { major: true, interests: true, campusId: true } });
  const words = [...meRow.interests, ...(meRow.major ? meRow.major.toLowerCase().split(/\W+/) : [])].filter((w) => w.length > 2);
  const matches = (text: string) => words.some((w) => text.toLowerCase().includes(w.toLowerCase()));

  // Spaces: public, not joined, at my campus or all-CUNY, ranked by campus + interest match.
  const spaceRows = await prisma.space.findMany({
    where: {
      visibility: 'PUBLIC',
      members: { none: { userId: viewer.id } },
      OR: [{ campusId: null }, ...(meRow.campusId ? [{ campusId: meRow.campusId }] : [])],
    },
    select: { ...spaceFullSelect, campusId: true },
    take: 100,
  });
  const scored = spaceRows
    .map((s) => ({
      s,
      score:
        (s.campusId && s.campusId === meRow.campusId ? 2 : 0) +
        (matches(`${s.name} ${s.category ?? ''} ${s.description} ${s.courseCode ?? ''}`) ? 3 : 0) +
        (s.forumMode ? 1 : 0) +
        s._count.members / 100,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.s);

  // Events this week, my campus first.
  const myCampusCode = meRow.campusId
    ? (await prisma.campus.findUnique({ where: { id: meRow.campusId }, select: { code: true } }))?.code
    : undefined;
  const week = await listEvents(viewer, { when: 'week', limit: 30 });
  const events = week
    .sort((a, b) => Number(b.campus?.code === myCampusCode) - Number(a.campus?.code === myCampusCode))
    .slice(0, 6);

  // People: adults, visible, not already connected, same campus or shared interests.
  const rel = new RelationshipLoader(viewer.id);
  await rel.load();
  const people = await prisma.user.findMany({
    where: {
      AND: [
        { emailVerified: true, id: { notIn: [viewer.id, ...rel.connected] } },
        adultWhere(),
        visibleProfileWhere(viewer, rel.connected),
        {
          OR: [
            ...(meRow.campusId ? [{ campusId: meRow.campusId }] : []),
            ...(meRow.interests.length ? [{ interests: { hasSome: meRow.interests } }] : []),
            ...(meRow.major ? [{ major: { equals: meRow.major, mode: 'insensitive' as const } }] : []),
          ],
        },
      ],
    },
    select: cardUserSelect,
    take: 6,
    orderBy: { createdAt: 'desc' },
  });

  return {
    spaces: await serializeSpaces(scored, viewer),
    events,
    people: await Promise.all(people.map((p) => buildCard(p, viewer, rel))),
  };
}
