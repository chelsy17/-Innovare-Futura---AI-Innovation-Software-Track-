import { Router } from 'express';
import { ah } from '../../lib/http.js';
import * as c from './controller.js';

/** Public: the signup form needs the campus list. */
export const campusesPublicRouter = Router();
campusesPublicRouter.get('/campuses', ah(c.list));

export const campusesRouter = Router();
campusesRouter.get('/campuses/:code', ah(c.detail));
