import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

export async function chat(req: Request, res: Response) {
  ok(res, await service.chat(viewerOf(me(req)), parse(schemas.chatBody, req.body)));
}

export async function status(_req: Request, res: Response) {
  ok(res, await service.getStatus());
}
