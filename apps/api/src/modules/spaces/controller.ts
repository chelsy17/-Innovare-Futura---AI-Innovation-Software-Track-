import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { slugParam } from '../../lib/zod-common.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

const viewer = (req: Request) => viewerOf(me(req));

export async function list(req: Request, res: Response) {
  ok(res, await service.list(viewer(req), parse(schemas.listQuery, req.query)));
}

export async function create(req: Request, res: Response) {
  ok(res, await service.create(viewer(req), parse(schemas.createBody, req.body)), 201);
}

export async function get(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.get(slug, viewer(req)));
}

export async function update(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.update(slug, viewer(req), parse(schemas.updateBody, req.body)));
}

export async function join(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.join(slug, viewer(req)));
}

export async function follow(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.join(slug, viewer(req), { followOnly: true }));
}

export async function leave(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.leave(slug, viewer(req)));
}

export async function members(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  const { status } = parse(schemas.membersQuery, req.query);
  ok(res, await service.members(slug, viewer(req), status));
}

export async function addMember(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.addMember(slug, viewer(req), parse(schemas.addMemberBody, req.body)), 201);
}

export async function updateMember(req: Request, res: Response) {
  const { slug, userId } = parse(schemas.memberParams, req.params);
  ok(res, await service.updateMember(slug, userId, viewer(req), parse(schemas.updateMemberBody, req.body)));
}

export async function removeMember(req: Request, res: Response) {
  const { slug, userId } = parse(schemas.memberParams, req.params);
  ok(res, await service.removeMember(slug, userId, viewer(req)));
}
