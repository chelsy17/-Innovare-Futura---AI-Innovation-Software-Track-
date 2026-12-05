import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { usernameParam } from '../../lib/zod-common.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

const viewer = (req: Request) => viewerOf(me(req));

export async function discover(req: Request, res: Response) {
  ok(res, await service.discover(viewer(req), parse(schemas.discoverQuery, req.query)));
}

export async function deck(req: Request, res: Response) {
  ok(res, await service.deck(viewer(req)));
}

export async function save(req: Request, res: Response) {
  const body = parse(schemas.saveBody, req.body);
  ok(res, await service.save(viewer(req), body.username, body.metAtEventId), 201);
}

export async function unsave(req: Request, res: Response) {
  const { username } = parse(usernameParam, req.params);
  ok(res, await service.unsave(viewer(req), username));
}
