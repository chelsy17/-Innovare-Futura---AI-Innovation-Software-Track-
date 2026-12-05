import { Router } from 'express';
import { ah } from '../../lib/http.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import * as c from './controller.js';

export const notesRouter = Router();

notesRouter.get('/users/:username/notes', ah(c.list));
notesRouter.post('/users/:username/notes', writeLimiter, ah(c.create));
notesRouter.patch('/notes/:id', ah(c.update));
notesRouter.delete('/notes/:id', ah(c.remove));
