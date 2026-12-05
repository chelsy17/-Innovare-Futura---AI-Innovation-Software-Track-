import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { idParam } from '../../lib/zod-common.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

const viewer = (req: Request) => viewerOf(me(req));

export async function overview(req: Request, res: Response) {
  ok(res, await service.overview(viewer(req)));
}

export async function request(req: Request, res: Response) {
  const { username } = parse(schemas.requestBody, req.body);
  ok(res, await service.request(viewer(req), username), 201);
}

export async function respond(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  const { action } = parse(schemas.respondBody, req.body);
  ok(res, await service.respond(viewer(req), id, action));
}

export async function remove(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.remove(viewer(req), id));
}
