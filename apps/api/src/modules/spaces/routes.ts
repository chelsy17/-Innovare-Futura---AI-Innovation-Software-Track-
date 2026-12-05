import { Router } from 'express';
import { ah } from '../../lib/http.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import * as c from './controller.js';

export const spacesRouter = Router();

spacesRouter.get('/spaces', ah(c.list));
spacesRouter.post('/spaces', writeLimiter, ah(c.create));
spacesRouter.get('/spaces/:slug', ah(c.get));
spacesRouter.patch('/spaces/:slug', ah(c.update));
spacesRouter.post('/spaces/:slug/join', ah(c.join));
spacesRouter.post('/spaces/:slug/follow', ah(c.follow));
spacesRouter.post('/spaces/:slug/leave', ah(c.leave));
spacesRouter.get('/spaces/:slug/members', ah(c.members));
spacesRouter.post('/spaces/:slug/members', ah(c.addMember));
spacesRouter.patch('/spaces/:slug/members/:userId', ah(c.updateMember));
spacesRouter.delete('/spaces/:slug/members/:userId', ah(c.removeMember));
