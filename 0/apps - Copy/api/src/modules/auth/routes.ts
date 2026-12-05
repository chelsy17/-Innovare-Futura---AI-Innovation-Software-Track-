import { Router } from 'express';
import { ah } from '../../lib/http.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/auth.js';
import * as c from './controller.js';

/** Public auth routes (mounted before requireAuth). */
export const authPublicRouter = Router();
authPublicRouter.post('/auth/signup', authLimiter, ah(c.signup));
authPublicRouter.post('/auth/verify', authLimiter, ah(c.verify));
authPublicRouter.post('/auth/resend', authLimiter, ah(c.resend));
authPublicRouter.post('/auth/login', authLimiter, ah(c.login));
authPublicRouter.post('/auth/logout', ah(c.logout));
authPublicRouter.get('/auth/me', requireAuth, ah(c.getMe));
