import { Router } from 'express';
import { ah } from '../../lib/http.js';
import * as c from './controller.js';

export const notificationsRouter = Router();

notificationsRouter.get('/notifications', ah(c.list));
notificationsRouter.patch('/notifications/read', ah(c.markRead));
