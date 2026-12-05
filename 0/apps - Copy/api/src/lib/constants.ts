import type { AccentHex, BadgeShape, ThemePattern, ThemePreset } from '@contract';

export const ACCENTS = ['#1C3FAA', '#E8432E', '#9B3FB5', '#138A4A', '#FF6319', '#F5C518', '#8B8E91'] as const satisfies readonly AccentHex[];
export const THEME_PRESETS = ['subway', 'night', 'riso', 'hudson'] as const satisfies readonly ThemePreset[];
export const THEME_PATTERNS = ['none', 'halftone', 'grid', 'stars'] as const satisfies readonly ThemePattern[];
export const BADGE_SHAPES = ['stamp', 'pin', 'ticket', 'patch'] as const satisfies readonly BadgeShape[];

export const BOROUGH_ACCENT: Record<string, AccentHex> = {
  MANHATTAN: '#1C3FAA',
  BROOKLYN: '#E8432E',
  QUEENS: '#9B3FB5',
  BRONX: '#138A4A',
  STATEN_ISLAND: '#FF6319',
};

export const RESERVED_USERNAMES = new Set(['me', 'admin', 'api', 'settings', 'planet', 'cuny']);

export const SESSION_COOKIE = 'pc_session';
export const SESSION_DAYS = 7;

export const VERIFY_CODE_TTL_MS = 15 * 60 * 1000;
export const VERIFY_MAX_ATTEMPTS = 5;

export const POST_MAX = 500;
export const COMMENT_MAX = 500;
export const NOTE_MAX = 280;
export const MAX_IMAGES = 4;
export const MAX_PINNED_BADGES = 6;
export const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 1600;

export const QR_SLOT_SECONDS = 30;
export const CHECKIN_GRACE_MS = 15 * 60 * 1000;
export const TRENDING_DAYS = 7;

/** A student counts as a minor if (current year − birth year) ≤ 18. */
export function isMinorBirthYear(birthYear: number, now = new Date()) {
  return now.getFullYear() - birthYear <= 18;
}

/** Achievement and role badge slugs (seeded). */
export const BADGE_SLUGS = {
  firstPost: 'first-post',
  explorer: 'explorer',
  socialButterfly: 'social-butterfly',
  clubOfficer: 'club-officer',
} as const;

export const SYSTEM_BADGES = [
  {
    slug: BADGE_SLUGS.firstPost,
    name: 'First Signal',
    description: 'Published your first post on Planet CUNY.',
    type: 'ACHIEVEMENT' as const,
    art: { shape: 'stamp', color: '#F5C518', glyph: '01', label: 'First Signal' },
  },
  {
    slug: BADGE_SLUGS.explorer,
    name: 'Campus Hopper',
    description: 'Checked in to events at 3 different CUNY campuses.',
    type: 'ACHIEVEMENT' as const,
    art: { shape: 'ticket', color: '#9B3FB5', glyph: '3X', label: 'Campus Hopper' },
  },
  {
    slug: BADGE_SLUGS.socialButterfly,
    name: 'Regular Rider',
    description: 'Checked in to 5 events.',
    type: 'ACHIEVEMENT' as const,
    art: { shape: 'pin', color: '#E8432E', glyph: '5', label: 'Regular Rider' },
  },
  {
    slug: BADGE_SLUGS.clubOfficer,
    name: 'Club Officer',
    description: 'Serves as an admin, editor or moderator of a club space.',
    type: 'ROLE' as const,
    art: { shape: 'patch', color: '#1C3FAA', glyph: 'CO', label: 'Club Officer' },
  },
];
