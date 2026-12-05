import { z } from 'zod';
import { imageUrlSchema, tagSchema, themeSchema, usernameSchema, cursorQuery } from '../../lib/zod-common.js';

const thisYear = new Date().getFullYear();

export const updateMeBody = z
  .object({
    displayName: z.string().trim().min(1).max(50),
    username: usernameSchema,
    pronouns: z.string().trim().max(30).nullable(),
    bio: z.string().trim().max(300).nullable(),
    avatarUrl: imageUrlSchema.nullable(),
    bannerUrl: imageUrlSchema.nullable(),
    campusCode: z.string().trim().toUpperCase().nullable(),
    major: z.string().trim().max(60).nullable(),
    classYear: z.number().int().min(thisYear - 10).max(thisYear + 8).nullable(),
    interests: z.array(tagSchema).max(10, 'Up to 10 interests'),
    theme: themeSchema,
    visibility: z.enum(['CUNY', 'CAMPUS', 'CONNECTIONS']),
    wallPolicy: z.enum(['OPEN', 'APPROVAL', 'OFF']),
    onboarded: z.boolean(),
  })
  .partial()
  .strict();

export const postsQuery = cursorQuery;
