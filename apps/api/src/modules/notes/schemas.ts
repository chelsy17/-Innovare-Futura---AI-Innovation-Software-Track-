import { z } from 'zod';
import { NOTE_MAX } from '../../lib/constants.js';
import { accentSchema } from '../../lib/zod-common.js';

export const createBody = z.object({
  body: z.string().trim().min(1, 'Write something first').max(NOTE_MAX, `Notes are limited to ${NOTE_MAX} characters`),
  color: accentSchema.nullable().optional(),
});

export const updateBody = z
  .object({
    status: z.enum(['VISIBLE', 'HIDDEN']).optional(),
    pinned: z.boolean().optional(),
  })
  .refine((b) => b.status !== undefined || b.pinned !== undefined, 'Send status or pinned');
