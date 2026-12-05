import { z } from 'zod';
import { usernameSchema } from '../../lib/zod-common.js';

export const requestBody = z.object({ username: usernameSchema });
export const respondBody = z.object({ action: z.enum(['accept', 'decline']) });
