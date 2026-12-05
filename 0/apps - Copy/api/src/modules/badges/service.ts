import { Prisma } from '@prisma/client';
import type { BadgeDetail, UserBadge } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { badRequest, notFound } from '../../lib/http.js';
import { BADGE_SLUGS, MAX_PINNED_BADGES } from '../../lib/constants.js';
import { badgeSelect, eventMiniSelect, toBadge, toEventMini, toUserBadge, userBadgeInclude } from '../../lib/dto.js';
import { emitBadgeEarned } from '../../sockets/emit.js';
import { notify } from '../notifications/service.js';

/**
 * Award a badge once. Returns the new UserBadge, or null if the user already had it.
 * Sends a BADGE_EARNED notification and a badge:earned socket event.
 */
export async function awardBadge(userId: string, badgeId: string, sourceEventId?: string | null): Promise<UserBadge | null> {
  const existing = await prisma.userBadge.findUnique({ where: { userId_badgeId: { userId, badgeId } }, select: { id: true } });
  if (existing) return null;
  let row;
  try {
    row = await prisma.userBadge.create({
      data: { userId, badgeId, sourceEventId: sourceEventId ?? null },
      include: userBadgeInclude,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') return null;
    throw err;
  }
  const dto = toUserBadge(row);
  emitBadgeEarned(userId, dto);
  await notify(userId, 'BADGE_EARNED', {
    message: `You earned the ${dto.badge.name} badge`,
    link: '/me/badges',
    badge: dto.badge,
    ...(dto.sourceEvent ? { event: dto.sourceEvent } : {}),
  });
  return dto;
}

async function awardBySlug(userId: string, slug: string) {
  const badge = await prisma.badge.findUnique({ where: { slug }, select: { id: true } });
  return badge ? awardBadge(userId, badge.id) : null;
}

/** Re-check achievements after something happened. Returns newly earned badges. */
export async function checkAchievements(userId: string, trigger: 'post' | 'checkin'): Promise<UserBadge[]> {
  const earned: UserBadge[] = [];
  if (trigger === 'post') {
    const posts = await prisma.post.count({ where: { authorId: userId, deletedAt: null } });
    if (posts >= 1) {
      const b = await awardBySlug(userId, BADGE_SLUGS.firstPost);
      if (b) earned.push(b);
    }
  }
  if (trigger === 'checkin') {
    const checkins = await prisma.eventCheckin.findMany({
      where: { userId },
      select: { event: { select: { campusId: true } } },
    });
    if (checkins.length >= 5) {
      const b = await awardBySlug(userId, BADGE_SLUGS.socialButterfly);
      if (b) earned.push(b);
    }
    const campuses = new Set(checkins.map((c) => c.event.campusId).filter(Boolean));
    if (campuses.size >= 3) {
      const b = await awardBySlug(userId, BADGE_SLUGS.explorer);
      if (b) earned.push(b);
    }
  }
  return earned;
}

/** Role badge, awarded when someone is promoted to ADMIN / EDITOR / MODERATOR. */
export function awardClubOfficer(userId: string) {
  return awardBySlug(userId, BADGE_SLUGS.clubOfficer);
}

export async function listUserBadges(userId: string): Promise<UserBadge[]> {
  const rows = await prisma.userBadge.findMany({
    where: { userId },
    include: userBadgeInclude,
    orderBy: [{ pinned: 'desc' }, { pinOrder: 'asc' }, { earnedAt: 'desc' }],
  });
  return rows.map(toUserBadge);
}

export async function pinnedBadges(userId: string, take = MAX_PINNED_BADGES): Promise<UserBadge[]> {
  const rows = await prisma.userBadge.findMany({
    where: { userId, pinned: true },
    include: userBadgeInclude,
    orderBy: { pinOrder: 'asc' },
    take,
  });
  return rows.map(toUserBadge);
}

/** Top N for the student card: pinned first, then most recent. */
export async function topBadges(userId: string, take = 3): Promise<UserBadge[]> {
  const rows = await prisma.userBadge.findMany({
    where: { userId },
    include: userBadgeInclude,
    orderBy: [{ pinned: 'desc' }, { pinOrder: 'asc' }, { earnedAt: 'desc' }],
    take,
  });
  return rows.map(toUserBadge);
}

/** Replace the pinned set with `badgeIds` in order (max 6). */
export async function setPins(userId: string, badgeIds: string[]): Promise<UserBadge[]> {
  const unique = [...new Set(badgeIds)];
  if (unique.length > MAX_PINNED_BADGES) throw badRequest('VALIDATION_ERROR', `You can pin up to ${MAX_PINNED_BADGES} badges.`);
  const owned = await prisma.userBadge.findMany({ where: { userId, badgeId: { in: unique } }, select: { badgeId: true } });
  if (owned.length !== unique.length) throw badRequest('VALIDATION_ERROR', 'You can only pin badges you have earned.');
  await prisma.$transaction([
    prisma.userBadge.updateMany({ where: { userId }, data: { pinned: false, pinOrder: null } }),
    ...unique.map((badgeId, i) =>
      prisma.userBadge.update({ where: { userId_badgeId: { userId, badgeId } }, data: { pinned: true, pinOrder: i } }),
    ),
  ]);
  return listUserBadges(userId);
}

/** Look up by id or slug (e.g. "first-post"). */
export async function getBadge(id: string): Promise<BadgeDetail> {
  const badge = await prisma.badge.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    select: { ...badgeSelect, event: { select: eventMiniSelect }, _count: { select: { owners: true } } },
  });
  if (!badge) throw notFound('Badge');
  return { ...toBadge(badge), holders: badge._count.owners, event: badge.event ? toEventMini(badge.event) : null };
}
