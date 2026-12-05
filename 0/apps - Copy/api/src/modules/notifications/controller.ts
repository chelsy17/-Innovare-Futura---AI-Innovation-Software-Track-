import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

export async function list(req: Request, res: Response) {
  const q = parse(schemas.listQuery, req.query);
  ok(res, await service.list(me(req).id, q.before, q.limit));
}

export async function markRead(req: Request, res: Response) {
  const body = parse(schemas.markReadBody, req.body ?? {});
  ok(res, await service.markRead(me(req).id, body.ids));
}
