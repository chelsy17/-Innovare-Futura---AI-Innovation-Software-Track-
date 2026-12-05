import { z } from 'zod';
import { MAX_PINNED_BADGES } from '../../lib/constants.js';

export const pinsBody = z.object({
  badgeIds: z.array(z.string().min(1)).max(MAX_PINNED_BADGES, `Up to ${MAX_PINNED_BADGES} pinned badges`),
});
