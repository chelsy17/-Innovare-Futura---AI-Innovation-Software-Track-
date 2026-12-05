import { z } from 'zod';
import { usernameSchema } from '../../lib/zod-common.js';

const thisYear = new Date().getFullYear();

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(254)
  .refine((e) => {
    const domain = e.split('@')[1] ?? '';
    return domain === 'cuny.edu' || domain.endsWith('.cuny.edu');
  }, 'Use your CUNY email (it must end in cuny.edu)');

export const signupBody = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password is too long'),
  username: usernameSchema,
  displayName: z.string().trim().min(1, 'Display name is required').max(50),
  birthYear: z.coerce
    .number()
    .int()
    .min(thisYear - 100, 'Enter a valid birth year')
    .max(thisYear - 12, 'You must be at least 12 to join'),
});

export const verifyBody = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().regex(/^\d{6}$/, 'The code is 6 digits'),
});

export const resendBody = z.object({ email: z.string().trim().toLowerCase().email() });

export const loginBody = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password').max(200),
});
