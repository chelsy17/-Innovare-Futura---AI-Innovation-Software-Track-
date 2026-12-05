import { Router } from 'express';
import { ah } from '../../lib/http.js';
import * as c from './controller.js';

export const searchRouter = Router();

searchRouter.get('/search', ah(c.search));
