import { Router } from 'express';
import { ah } from '../../lib/http.js';
import * as c from './controller.js';

export const cardsRouter = Router();

cardsRouter.get('/cards/discover', ah(c.discover));
cardsRouter.get('/cards/deck', ah(c.deck));
cardsRouter.post('/cards/save', ah(c.save));
cardsRouter.delete('/cards/save/:username', ah(c.unsave));
