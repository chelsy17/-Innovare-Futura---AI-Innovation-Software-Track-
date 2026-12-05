import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { idParam } from '../../lib/zod-common.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

export async function getBadge(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.getBadge(id));
}

export async function setPins(req: Request, res: Response) {
  const body = parse(schemas.pinsBody, req.body);
  ok(res, await service.setPins(me(req).id, body.badgeIds));
}
