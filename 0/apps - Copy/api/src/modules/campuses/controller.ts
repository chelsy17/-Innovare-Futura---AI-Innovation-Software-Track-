import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

export async function list(_req: Request, res: Response) {
  ok(res, await service.list());
}

export async function detail(req: Request, res: Response) {
  const { code } = parse(schemas.codeParam, req.params);
  ok(res, await service.detail(code, viewerOf(me(req))));
}
