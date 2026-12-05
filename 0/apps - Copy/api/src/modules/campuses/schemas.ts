import { z } from 'zod';

export const codeParam = z.object({ code: z.string().trim().toUpperCase().min(2).max(6) });
