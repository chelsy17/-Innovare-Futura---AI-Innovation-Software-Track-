import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { idParam, slugParam } from '../../lib/zod-common.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

const viewer = (req: Request) => viewerOf(me(req));

export async function feed(req: Request, res: Response) {
  const q = parse(schemas.feedQuery, req.query);
  ok(res, await service.feed(viewer(req), q.tab, q.before, q.limit));
}

export async function listSpacePosts(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  const q = parse(schemas.listQuery, req.query);
  ok(res, await service.listSpacePosts(slug, viewer(req), q.before, q.limit));
}

export async function createSpacePost(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.createSpacePost(slug, viewer(req), parse(schemas.createPostBody, req.body)), 201);
}

export async function createProfilePost(req: Request, res: Response) {
  ok(res, await service.createProfilePost(viewer(req), parse(schemas.createPostBody, req.body)), 201);
}

export async function getPost(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.getPost(id, viewer(req)));
}

export async function updatePost(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.updatePost(id, viewer(req), parse(schemas.updatePostBody, req.body)));
}

export async function deletePost(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.deletePost(id, viewer(req)));
}

export async function react(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  const { kind } = parse(schemas.reactBody, req.body);
  ok(res, await service.react(id, viewer(req), kind));
}

export async function listComments(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.listComments(id, viewer(req)));
}

export async function addComment(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.addComment(id, viewer(req), parse(schemas.commentBody, req.body)), 201);
}

export async function deleteComment(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.deleteComment(id, viewer(req)));
}
