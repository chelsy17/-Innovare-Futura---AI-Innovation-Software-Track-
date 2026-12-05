import type { ZodTypeAny, z } from 'zod';
import { HttpError } from './http.js';

/** Parse with Zod or throw a 400 VALIDATION_ERROR with field details. */
export function parse<S extends ZodTypeAny>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ path: i.path.join('.') || '(root)', message: i.message }));
    const first = details[0];
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      first ? `${first.path === '(root)' ? '' : first.path + ': '}${first.message}` : 'Invalid input.',
      details,
    );
  }
  return result.data;
}
