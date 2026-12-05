import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { usernameParam } from '../../lib/zod-common.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

const viewer = (req: Request) => viewerOf(me(req));
const username = (req: Request) => {
  const u = parse(usernameParam, req.params).username;
  return u === 'me' ? me(req).username : u;
};

export async function getMe(req: Request, res: Response) {
  ok(res, await service.buildMe(me(req).id));
}

export async function updateMe(req: Request, res: Response) {
  ok(res, await service.updateMe(viewer(req), parse(schemas.updateMeBody, req.body)));
}

export async function suggestions(req: Request, res: Response) {
  ok(res, await service.suggestions(viewer(req)));
}

export async function profile(req: Request, res: Response) {
  ok(res, await service.getProfile(username(req), viewer(req)));
}

export async function card(req: Request, res: Response) {
  ok(res, await service.getCard(username(req), viewer(req)));
}

export async function posts(req: Request, res: Response) {
  const q = parse(schemas.postsQuery, req.query);
  ok(res, await service.userPosts(username(req), viewer(req), q.before, q.limit));
}

export async function badges(req: Request, res: Response) {
  ok(res, await service.userBadges(username(req), viewer(req)));
}

export async function eventsAttended(req: Request, res: Response) {
  ok(res, await service.eventsAttended(username(req), viewer(req)));
}

export async function spaces(req: Request, res: Response) {
  ok(res, await service.userSpaces(username(req), viewer(req)));
}

export async function connections(req: Request, res: Response) {
  ok(res, await service.userConnections(username(req), viewer(req)));
}
