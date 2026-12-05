import { Router } from 'express';
import { ah } from '../../lib/http.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import * as c from './controller.js';

export const connectionsRouter = Router();

connectionsRouter.get('/connections', ah(c.overview));
connectionsRouter.post('/connections', writeLimiter, ah(c.request));
connectionsRouter.patch('/connections/:id', ah(c.respond));
connectionsRouter.delete('/connections/:id', ah(c.remove));
