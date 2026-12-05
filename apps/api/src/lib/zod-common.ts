import { z } from 'zod';
import { ACCENTS, BADGE_SHAPES, MAX_IMAGES, THEME_PATTERNS, THEME_PRESETS } from './constants.js';

export const accentSchema = z.enum(ACCENTS);

export const themeSchema = z.object({
  preset: z.enum(THEME_PRESETS),
  accent: accentSchema,
  pattern: z.enum(THEME_PATTERNS),
});

export const badgeArtSchema = z.object({
  shape: z.enum(BADGE_SHAPES),
  color: accentSchema,
  glyph: z
    .string()
    .trim()
    .min(1)
    .max(3)
    .regex(/^[A-Za-z0-9&#+]+$/, 'Glyph may only use letters, digits, & # +'),
  label: z.string().trim().min(1).max(24),
});

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be at most 20 characters')
  .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, numbers and underscores only');

export const mediaItemSchema = z.object({
  url: z.string().regex(/^\/uploads\/[A-Za-z0-9/_-]+\.webp$/, 'Images must come from the upload endpoint'),
  width: z.number().int().positive().max(4000),
  height: z.number().int().positive().max(4000),
});

export const mediaSchema = z.array(mediaItemSchema).max(MAX_IMAGES, `Up to ${MAX_IMAGES} images`);

export const imageUrlSchema = z
  .string()
  .regex(/^\/uploads\/[A-Za-z0-9/_-]+\.webp$/, 'Images must come from the upload endpoint');

export const cursorQuery = z.object({
  before: z
    .string()
    .datetime({ offset: true })
    .optional()
    .describe('ISO timestamp of the last item already loaded'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const idParam = z.object({ id: z.string().min(1).max(64) });
export const usernameParam = z.object({ username: z.string().trim().toLowerCase().min(1).max(40) });
export const slugParam = z.object({ slug: z.string().trim().toLowerCase().min(1).max(80) });

/** Tags/interests: short lowercase words. */
export const tagSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(30)
  .regex(/^[a-z0-9][a-z0-9 \-+#&.]*$/, 'Tags use letters, numbers, spaces and - + # & .');
