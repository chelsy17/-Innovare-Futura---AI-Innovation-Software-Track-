import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { clearSessionCookie, setSessionCookie } from '../../lib/session.js';
import { me } from '../../middleware/auth.js';
import { buildMe } from '../users/service.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

export async function signup(req: Request, res: Response) {
  const body = parse(schemas.signupBody, req.body);
  ok(res, await service.signup(body), 201);
}

export async function verify(req: Request, res: Response) {
  const body = parse(schemas.verifyBody, req.body);
  const userId = await service.verify(body);
  setSessionCookie(res, userId);
  ok(res, await buildMe(userId));
}

export async function resend(req: Request, res: Response) {
  const body = parse(schemas.resendBody, req.body);
  ok(res, await service.resend(body.email));
}

export async function login(req: Request, res: Response) {
  const body = parse(schemas.loginBody, req.body);
  const userId = await service.login(body);
  setSessionCookie(res, userId);
  ok(res, await buildMe(userId));
}

export async function logout(_req: Request, res: Response) {
  clearSessionCookie(res);
  ok(res, { ok: true });
}

export async function getMe(req: Request, res: Response) {
  ok(res, await buildMe(me(req).id));
}
