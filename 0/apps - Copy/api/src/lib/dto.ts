/**
 * Shared Prisma selects and serializers. Every function here returns a type from the
 * web contract (apps/web/src/lib/types.ts), so the compiler enforces the API shape.
 */
import type { Prisma } from '@prisma/client';
import type {
  AccentHex,
  Badge,
  BadgeArt,
  CampusMini,
  EventMini,
  EventStatus,
  SpaceMini,
  Theme,
  UserBadge,
  UserMini,
} from '@contract';
import { ACCENTS, BADGE_SHAPES, CHECKIN_GRACE_MS, THEME_PATTERNS, THEME_PRESETS } from './constants.js';

// ─── Selects ────────────────────────────────────────────────────────────

export const campusMiniSelect = {
  code: true,
  name: true,
  shortName: true,
  borough: true,
  type: true,
} satisfies Prisma.CampusSelect;

export const userMiniSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  pronouns: true,
  theme: true,
  campus: { select: campusMiniSelect },
} satisfies Prisma.UserSelect;

export const spaceMiniSelect = {
  id: true,
  slug: true,
  name: true,
  type: true,
  forumMode: true,
  accent: true,
  avatarUrl: true,
  verified: true,
  campus: { select: campusMiniSelect },
} satisfies Prisma.SpaceSelect;

export const badgeSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  type: true,
  art: true,
  event: { select: { id: true } },
} satisfies Prisma.BadgeSelect;

export const eventMiniSelect = {
  id: true,
  title: true,
  startsAt: true,
  endsAt: true,
  location: true,
  cancelledAt: true,
  campus: { select: campusMiniSelect },
} satisfies Prisma.EventSelect;

export const userBadgeInclude = {
  badge: { select: badgeSelect },
  sourceEvent: { select: eventMiniSelect },
} satisfies Prisma.UserBadgeInclude;

type UserMiniRow = Prisma.UserGetPayload<{ select: typeof userMiniSelect }>;
type SpaceMiniRow = Prisma.SpaceGetPayload<{ select: typeof spaceMiniSelect }>;
type BadgeRow = Prisma.BadgeGetPayload<{ select: typeof badgeSelect }>;
type EventMiniRow = Prisma.EventGetPayload<{ select: typeof eventMiniSelect }>;
type UserBadgeRow = Prisma.UserBadgeGetPayload<{ include: typeof userBadgeInclude }>;

// ─── JSON column helpers ────────────────────────────────────────────────

const DEFAULT_THEME: Theme = { preset: 'subway', accent: '#1C3FAA', pattern: 'none' };

export function asAccent(value: unknown, fallback: AccentHex = '#1C3FAA'): AccentHex {
  return (ACCENTS as readonly string[]).includes(value as string) ? (value as AccentHex) : fallback;
}

export function asTheme(value: unknown): Theme {
  const v = (value ?? {}) as Partial<Theme>;
  return {
    preset: (THEME_PRESETS as readonly string[]).includes(v.preset as string) ? v.preset! : DEFAULT_THEME.preset,
    accent: asAccent(v.accent, DEFAULT_THEME.accent),
    pattern: (THEME_PATTERNS as readonly string[]).includes(v.pattern as string) ? v.pattern! : DEFAULT_THEME.pattern,
  };
}

export function asBadgeArt(value: unknown, fallbackLabel = 'Badge'): BadgeArt {
  const v = (value ?? {}) as Partial<BadgeArt>;
  return {
    shape: (BADGE_SHAPES as readonly string[]).includes(v.shape as string) ? v.shape! : 'stamp',
    color: asAccent(v.color),
    glyph: typeof v.glyph === 'string' && v.glyph ? v.glyph.slice(0, 3) : 'PC',
    label: typeof v.label === 'string' && v.label ? v.label.slice(0, 24) : fallbackLabel.slice(0, 24),
  };
}

// ─── Serializers ────────────────────────────────────────────────────────

export function toCampusMini(c: CampusMini | null | undefined): CampusMini | null {
  return c ? { code: c.code, name: c.name, shortName: c.shortName, borough: c.borough, type: c.type } : null;
}

export function toUserMini(u: UserMiniRow): UserMini {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    pronouns: u.pronouns,
    campus: toCampusMini(u.campus),
    accent: asTheme(u.theme).accent,
  };
}

export function toSpaceMini(s: SpaceMiniRow): SpaceMini {
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    type: s.type,
    forumMode: s.forumMode,
    accent: asAccent(s.accent),
    avatarUrl: s.avatarUrl,
    verified: s.verified,
    campus: toCampusMini(s.campus),
  };
}

export function toBadge(b: BadgeRow): Badge {
  return {
    id: b.id,
    slug: b.slug,
    name: b.name,
    description: b.description,
    type: b.type,
    art: asBadgeArt(b.art, b.name),
    eventId: b.event?.id ?? null,
  };
}

export function eventStatus(e: { startsAt: Date; endsAt: Date; cancelledAt: Date | null }, now = new Date()): EventStatus {
  if (e.cancelledAt) return 'CANCELLED';
  if (now < e.startsAt) return 'UPCOMING';
  if (now <= e.endsAt) return 'LIVE';
  return 'ENDED';
}

export function checkinWindow(e: { startsAt: Date; endsAt: Date; cancelledAt: Date | null }, now = new Date()) {
  const opensAt = new Date(e.startsAt.getTime() - CHECKIN_GRACE_MS);
  const closesAt = new Date(e.endsAt.getTime() + CHECKIN_GRACE_MS);
  return { opensAt, closesAt, isOpen: !e.cancelledAt && now >= opensAt && now <= closesAt };
}

export function toEventMini(e: EventMiniRow, now = new Date()): EventMini {
  return {
    id: e.id,
    title: e.title,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    campus: toCampusMini(e.campus),
    location: e.location,
    status: eventStatus(e, now),
  };
}

export function toUserBadge(ub: UserBadgeRow): UserBadge {
  return {
    badge: toBadge(ub.badge),
    earnedAt: ub.earnedAt.toISOString(),
    pinned: ub.pinned,
    pinOrder: ub.pinOrder,
    sourceEvent: ub.sourceEvent ? toEventMini(ub.sourceEvent) : null,
  };
}

/** Cursor helper: fetch `limit + 1` rows, return the page and the next `before` cursor. */
export function pageOf<T, R>(rows: R[], limit: number, map: (rows: R[]) => T[] | Promise<T[]>, cursorOf: (row: R) => Date) {
  const hasMore = rows.length > limit;
  const slice = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore && slice.length ? cursorOf(slice[slice.length - 1]!).toISOString() : null;
  return Promise.resolve(map(slice)).then((items) => ({ items, nextCursor }));
}
