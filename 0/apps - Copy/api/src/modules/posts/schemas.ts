import { z } from 'zod';
import { COMMENT_MAX, POST_MAX } from '../../lib/constants.js';
import { cursorQuery, mediaSchema } from '../../lib/zod-common.js';

export const postMetaSchema = z
  .object({
    lostFound: z
      .object({
        status: z.enum(['LOST', 'FOUND']),
        location: z.string().trim().max(80).optional(),
      })
      .optional(),
    scholarship: z
      .object({
        deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Deadline must be YYYY-MM-DD').optional(),
        amount: z.string().trim().max(40).optional(),
        link: z.string().trim().url('Link must be a full URL').max(300).optional(),
      })
      .optional(),
  })
  .strict();

export const createPostBody = z.object({
  body: z.string().trim().min(1, 'Write something first').max(POST_MAX, `Posts are limited to ${POST_MAX} characters`),
  type: z.enum(['POST', 'LOST_FOUND', 'SCHOLARSHIP', 'EVENT_SHARE']).default('POST'),
  media: mediaSchema.default([]),
  meta: postMetaSchema.default({}),
  eventId: z.string().min(1).optional(),
  isAnonymous: z.boolean().default(false),
});

export const updatePostBody = z.object({
  body: z.string().trim().min(1).max(POST_MAX).optional(),
  meta: postMetaSchema.optional(),
});

export const feedQuery = cursorQuery.extend({
  tab: z.enum(['following', 'campus', 'all', 'trending']).default('following'),
});

export const listQuery = cursorQuery;

export const commentBody = z.object({
  body: z.string().trim().min(1, 'Write something first').max(COMMENT_MAX, `Comments are limited to ${COMMENT_MAX} characters`),
  parentId: z.string().min(1).optional(),
  isAnonymous: z.boolean().default(false),
});

export const reactBody = z.object({ kind: z.enum(['LIKE', 'UP', 'DOWN']) });
