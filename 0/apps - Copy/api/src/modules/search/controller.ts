import type { Request, Response } from 'express';
import { ok } from '../../lib/http.js';
import { parse } from '../../lib/validate.js';
import { viewerOf } from '../../lib/viewer.js';
import { me } from '../../middleware/auth.js';
import * as schemas from './schemas.js';
import * as service from './service.js';

export async function search(req: Request, res: Response) {
  const q = parse(schemas.searchQuery, req.query);
  ok(res, await service.search(viewerOf(me(req)), q.q, q.type));
}
