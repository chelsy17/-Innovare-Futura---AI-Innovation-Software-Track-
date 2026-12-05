import { z } from 'zod';
import { accentSchema, imageUrlSchema, usernameSchema } from '../../lib/zod-common.js';

const nullableText = (max: number) => z.string().trim().max(max).nullable().optional();

export const listQuery = z.object({
  type: z.enum(['PAGE', 'GROUP']).optional(),
  forum: z.enum(['true', 'false']).optional(),
  campus: z.string().trim().toUpperCase().optional(),
  category: z.string().trim().max(40).optional(),
  q: z.string().trim().max(80).optional(),
  mine: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const createBody = z.object({
  type: z.enum(['PAGE', 'GROUP']),
  name: z.string().trim().min(3, 'Name must be at least 3 characters').max(60),
  description: z.string().trim().max(1000).optional(),
  campusCode: z.string().trim().toUpperCase().nullable().optional(),
  category: nullableText(40),
  courseCode: nullableText(20),
  forumMode: z.boolean().optional(),
  allowAnonymous: z.boolean().optional(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
  joinPolicy: z.enum(['OPEN', 'REQUEST', 'INVITE']).optional(),
  accent: accentSchema.optional(),
  avatarUrl: imageUrlSchema.nullable().optional(),
  bannerUrl: imageUrlSchema.nullable().optional(),
});

export const updateBody = createBody.omit({ type: true }).partial();

export const membersQuery = z.object({ status: z.enum(['ACTIVE', 'PENDING']).default('ACTIVE') });

export const addMemberBody = z.object({
  username: usernameSchema,
  role: z.enum(['ADMIN', 'EDITOR', 'MODERATOR', 'MEMBER', 'FOLLOWER']).optional(),
});

export const updateMemberBody = z
  .object({
    status: z.literal('ACTIVE').optional(),
    role: z.enum(['OWNER', 'ADMIN', 'EDITOR', 'MODERATOR', 'MEMBER', 'FOLLOWER']).optional(),
  })
  .refine((b) => b.status || b.role, 'Send status or role');

export const memberParams = z.object({ slug: z.string().trim().toLowerCase().min(1), userId: z.string().min(1) });
