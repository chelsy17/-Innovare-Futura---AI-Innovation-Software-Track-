import { Router } from 'express';
import { ah } from '../../lib/http.js';
import * as c from './controller.js';

export const usersRouter = Router();

// /users/me/* must be registered before /users/:username/*
usersRouter.get('/users/me', ah(c.getMe));
usersRouter.patch('/users/me', ah(c.updateMe));
usersRouter.get('/users/me/suggestions', ah(c.suggestions));

// ":username" also accepts "me".
usersRouter.get('/users/:username', ah(c.profile));
usersRouter.get('/users/:username/card', ah(c.card));
usersRouter.get('/users/:username/posts', ah(c.posts));
usersRouter.get('/users/:username/badges', ah(c.badges));
usersRouter.get('/users/:username/events-attended', ah(c.eventsAttended));
usersRouter.get('/users/:username/spaces', ah(c.spaces));
usersRouter.get('/users/:username/connections', ah(c.connections));
