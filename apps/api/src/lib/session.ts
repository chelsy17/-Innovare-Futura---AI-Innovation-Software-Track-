import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { env } from '../config/env.js';
import { SESSION_COOKIE, SESSION_DAYS } from './constants.js';

const MAX_AGE_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export function signSession(userId: string) {
  return jwt.sign({ sub: userId }, env.SESSION_SECRET, { expiresIn: `${SESSION_DAYS}d` });
}

/** Returns the user id, or null for a missing/invalid/expired token. */
export function verifySession(token: string | undefined | null): string | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.SESSION_SECRET);
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, userId: string) {
  res.cookie(SESSION_COOKIE, signSession(userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    maxAge: MAX_AGE_MS,
    path: '/',
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: 'lax', secure: env.isProd, path: '/' });
}

/** Minimal cookie header parser for Socket.IO handshakes. */
export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return undefined;
}
