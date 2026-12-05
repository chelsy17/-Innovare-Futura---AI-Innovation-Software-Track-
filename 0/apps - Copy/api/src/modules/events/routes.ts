import { Router } from 'express';
import { ah } from '../../lib/http.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import * as c from './controller.js';

export const eventsRouter = Router();

eventsRouter.get('/events', ah(c.list));
eventsRouter.get('/spaces/:slug/events', ah(c.listSpaceEvents));
eventsRouter.post('/spaces/:slug/events', writeLimiter, ah(c.create));
eventsRouter.get('/events/:id', ah(c.get));
eventsRouter.patch('/events/:id', ah(c.update));
eventsRouter.delete('/events/:id', ah(c.cancel));
eventsRouter.get('/events/:id/ics', ah(c.ics));
eventsRouter.post('/events/:id/rsvp', ah(c.rsvp));
eventsRouter.get('/events/:id/checkin-code', ah(c.station));
eventsRouter.post('/events/:id/checkin', writeLimiter, ah(c.checkin));
eventsRouter.get('/events/:id/attendees', ah(c.attendees));
