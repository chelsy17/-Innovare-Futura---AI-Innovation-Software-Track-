import type { Prisma } from '@prisma/client';
import type { StudentCard, UserSpace } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { asTheme, spaceMiniSelect, toSpaceMini, toUserMini, userMiniSelect } from '../../lib/dto.js';
import { canSeeFull, type RelationshipLoader, type Viewer } from '../../lib/viewer.js';
import { topBadges } from '../badges/service.js';

export const cardUserSelect = {
  ...userMiniSelect,
  visibility: true,
  campusId: true,
  major: true,
  classYear: true,
  interests: true,
  serial: true,
  createdAt: true,
  birthYear: true,
} satisfies Prisma.UserSelect;

export type CardUserRow = Prisma.UserGetPayload<{ select: typeof cardUserSelect }>;

/** Spaces a user belongs to, hiding private groups the viewer isn't in. Highest role first. */
export async function visibleSpacesOf(userId: string, viewer: Viewer, take?: number): Promise<UserSpace[]> {
  const rows = await prisma.spaceMember.findMany({
    where: {
      userId,
      status: 'ACTIVE',
      ...(userId === viewer.id || viewer.role === 'ADMIN'
        ? {}
        : {
            space: {
              OR: [{ visibility: 'PUBLIC' }, { members: { some: { userId: viewer.id, status: 'ACTIVE' } } }],
            },
          }),
    },
    select: { role: true, space: { select: spaceMiniSelect } },
    orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
    ...(take ? { take } : {}),
  });
  return rows.map((r) => ({ space: toSpaceMini(r.space), role: r.role }));
}

export async function buildCard(u: CardUserRow, viewer: Viewer, rel: RelationshipLoader): Promise<StudentCard> {
  await rel.load();
  const relationship = await rel.relationship(u.id);
  const full = canSeeFull(viewer, u, rel.connected);
  const base = {
    user: toUserMini(u),
    theme: asTheme(u.theme),
    qrPath: `/connect/${u.username}`,
    relationship,
  };
  if (!full) {
    return {
      ...base,
      restricted: true,
      major: null,
      classYear: null,
      interests: [],
      serial: null,
      memberSince: null,
      topBadges: [],
      topSpaces: [],
    };
  }
  const [badges, spaces] = await Promise.all([topBadges(u.id, 3), visibleSpacesOf(u.id, viewer, 3)]);
  return {
    ...base,
    restricted: false,
    major: u.major,
    classYear: u.classYear,
    interests: u.interests,
    serial: u.serial,
    memberSince: u.createdAt.toISOString(),
    topBadges: badges,
    topSpaces: spaces,
  };
}
