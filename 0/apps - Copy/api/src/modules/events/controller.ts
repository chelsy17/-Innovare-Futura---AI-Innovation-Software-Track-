import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { idParam, slugParam } from '../../lib/zod-common.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

const viewer = (req: Request) => viewerOf(me(req));

export async function list(req: Request, res: Response) {
  ok(res, await service.list(viewer(req), parse(schemas.listQuery, req.query)));
}

export async function listSpaceEvents(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.list(viewer(req), parse(schemas.listQuery, { ...req.query, space: slug })));
}

export async function create(req: Request, res: Response) {
  const { slug } = parse(slugParam, req.params);
  ok(res, await service.create(slug, viewer(req), parse(schemas.createBody, req.body)), 201);
}

export async function get(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.get(id, viewer(req)));
}

export async function update(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.update(id, viewer(req), parse(schemas.updateBody, req.body)));
}

export async function cancel(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.cancel(id, viewer(req)));
}

export async function rsvp(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  const { status } = parse(schemas.rsvpBody, req.body);
  ok(res, await service.rsvp(id, viewer(req), status));
}

export async function station(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  res.setHeader('Cache-Control', 'no-store');
  ok(res, await service.station(id, viewer(req)));
}

export async function checkin(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.checkin(id, viewer(req), parse(schemas.checkinBody, req.body)), 201);
}

export async function attendees(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  ok(res, await service.attendees(id, viewer(req)));
}

export async function ics(req: Request, res: Response) {
  const { id } = parse(idParam, req.params);
  const file = await service.ics(id, viewer(req));
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  res.send(file.body);
}
