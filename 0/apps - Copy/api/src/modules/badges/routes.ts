import { Router } from 'express';
import { ah } from '../../lib/http.js';
import * as c from './controller.js';

export const badgesRouter = Router();

badgesRouter.get('/badges/:id', ah(c.getBadge));
badgesRouter.put('/users/me/badges/pins', ah(c.setPins));
