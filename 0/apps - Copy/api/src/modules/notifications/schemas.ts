import { z } from 'zod';
import { cursorQuery } from '../../lib/zod-common.js';

export const listQuery = cursorQuery;
export const markReadBody = z.object({ ids: z.array(z.string().min(1)).max(200).optional() });
