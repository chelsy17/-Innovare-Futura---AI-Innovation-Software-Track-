import { z } from 'zod';
import { cursorQuery, usernameSchema } from '../../lib/zod-common.js';

export const discoverQuery = cursorQuery.extend({
  campus: z.string().trim().toUpperCase().optional(),
  major: z.string().trim().max(60).optional(),
  interest: z.string().trim().toLowerCase().max(30).optional(),
});

export const saveBody = z.object({
  username: usernameSchema,
  metAtEventId: z.string().min(1).optional(),
});
