import express, { Router } from 'express';
import cookieParser from 'cookie-parser';
import type { Health } from '@contract';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { ah, ok } from './lib/http.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { aiRouter } from './modules/ai/routes.js';
import { authPublicRouter } from './modules/auth/routes.js';
import { badgesRouter } from './modules/badges/routes.js';
import { campusesPublicRouter, campusesRouter } from './modules/campuses/routes.js';
import { cardsRouter } from './modules/cards/routes.js';
import { connectionsRouter } from './modules/connections/routes.js';
import { eventsRouter } from './modules/events/routes.js';
import { notesRouter } from './modules/notes/routes.js';
import { notificationsRouter } from './modules/notifications/routes.js';
import { postsRouter } from './modules/posts/routes.js';
import { searchRouter } from './modules/search/routes.js';
import { spacesRouter } from './modules/spaces/routes.js';
import { uploadsRouter } from './modules/uploads/routes.js';
import { usersRouter } from './modules/users/routes.js';

export const VERSION = '0.1.0';

export function createApp() {
  const app = express();

  // The Vite dev server proxies to us from localhost; trust it for the client IP (rate limits).
  app.set('trust proxy', 'loopback');
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Uploaded images (already re-encoded to WebP).
  app.use(
    '/uploads',
    express.static(env.uploadDir, {
      maxAge: '7d',
      immutable: true,
      index: false,
      setHeaders: (res) => res.setHeader('Content-Security-Policy', "default-src 'none'"),
    }),
  );

  const api = Router();

  // Public
  api.get(
    '/health',
    ah(async (_req, res) => {
      let db: Health['db'] = 'up';
      try {
        await prisma.$queryRaw`SELECT 1`;
      } catch {
        db = 'down';
      }
      ok<Health>(res, { ok: db === 'up', time: new Date().toISOString(), db, version: VERSION });
    }),
  );
  api.use(authPublicRouter);
  api.use(campusesPublicRouter);

  // Everything below requires a verified session.
  api.use(requireAuth);
  api.use(usersRouter);
  api.use(badgesRouter);
  api.use(notesRouter);
  api.use(connectionsRouter);
  api.use(cardsRouter);
  api.use(spacesRouter);
  api.use(postsRouter);
  api.use(eventsRouter);
  api.use(campusesRouter);
  api.use(notificationsRouter);
  api.use(searchRouter);
  api.use(uploadsRouter);
  api.use(aiRouter);

  app.use('/api', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
