import { Router } from 'express';
import { ah } from '../../lib/http.js';
import { aiLimiter } from '../../middleware/rateLimit.js';
import * as c from './controller.js';

export const aiRouter = Router();

aiRouter.get('/ai/status', ah(c.status));
aiRouter.post('/ai/chat', aiLimiter, ah(c.chat));
