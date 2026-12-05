import { z } from 'zod';

export const chatBody = z.object({
  message: z.string().trim().min(1, 'Type a message first').max(1000, 'Messages are limited to 1000 characters'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      }),
    )
    .max(10)
    .default([]),
});
