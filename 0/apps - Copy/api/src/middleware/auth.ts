import type { NextFunction, Request, Response } from 'express';
import type { User } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { verifySession } from '../lib/session.js';
import { SESSION_COOKIE } from '../lib/constants.js';
import { unauthorized } from '../lib/http.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Requires a valid session for a verified user. Sets req.user. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const userId = verifySession(req.cookies?.[SESSION_COOKIE]);
    if (!userId) return next(unauthorized());
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.emailVerified) return next(unauthorized());
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/** The signed-in user. Only call in routes behind requireAuth. */
export function me(req: Request): User {
  if (!req.user) throw unauthorized();
  return req.user;
}
