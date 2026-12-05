import { z } from 'zod';
import { accentSchema, tagSchema } from '../../lib/zod-common.js';

const dateTime = z.string().datetime({ offset: true, message: 'Use an ISO date-time' });

export const listQuery = z.object({
  when: z.enum(['now', 'today', 'week', 'upcoming', 'past']).default('upcoming'),
  campus: z.string().trim().toUpperCase().optional(),
  tag: z.string().trim().toLowerCase().optional(),
  space: z.string().trim().toLowerCase().optional(),
  before: dateTime.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const badgeArtInput = z
  .object({
    shape: z.enum(['stamp', 'pin', 'ticket', 'patch']),
    color: accentSchema,
    glyph: z.string().trim().min(1).max(3).regex(/^[A-Za-z0-9&#+]+$/, 'Glyph may only use letters, digits, & # +'),
    label: z.string().trim().min(1).max(24),
  })
  .partial();

const eventFields = {
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(80),
  description: z.string().trim().max(2000).optional(),
  startsAt: dateTime,
  endsAt: dateTime,
  campusCode: z.string().trim().toUpperCase().nullable().optional(),
  location: z.string().trim().max(120).nullable().optional(),
  onlineUrl: z.string().trim().url('Online link must be a full URL').max(300).nullable().optional(),
  capacity: z.number().int().min(1).max(10000).nullable().optional(),
  tags: z.array(tagSchema).max(8, 'Up to 8 tags').optional(),
  checkinMethod: z.enum(['QR', 'CODE', 'BUTTON']).optional(),
};

const timesValid = (b: { startsAt?: string; endsAt?: string }) =>
  !b.startsAt || !b.endsAt || new Date(b.endsAt).getTime() > new Date(b.startsAt).getTime();

export const createBody = z
  .object({ ...eventFields, badgeArt: badgeArtInput.optional() })
  .refine(timesValid, { message: 'The event must end after it starts', path: ['endsAt'] });

export const updateBody = z.object(eventFields).partial().refine(timesValid, {
  message: 'The event must end after it starts',
  path: ['endsAt'],
});

export const rsvpBody = z.object({ status: z.enum(['GOING', 'INTERESTED']).nullable() });

export const checkinBody = z.object({
  method: z.enum(['QR', 'CODE', 'BUTTON']),
  token: z.string().trim().max(64).optional(),
  code: z.string().trim().max(12).optional(),
});
