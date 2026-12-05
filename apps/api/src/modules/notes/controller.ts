import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { idParam, usernameParam } from '../../lib/zod-common.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

const viewer = (req: Request) => viewerOf(me(req));

export async function list(req: Request, res: Response) {
  const { username } = parse(usernameParam, req.params);
  ok(res, await service.list(username, viewer(req)));
}

export async function create(req: Request, res: Response) {
  const { username } = parse(usernameParam, req.params);
  ok(res, await service.create(username, viewer(req), parse(schemas.createBody, req.body)), 201);
}

export async function update(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.update(id, viewer(req), parse(schemas.updateBody, req.body)));
}

export async function remove(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.remove(id, viewer(req)));
}
