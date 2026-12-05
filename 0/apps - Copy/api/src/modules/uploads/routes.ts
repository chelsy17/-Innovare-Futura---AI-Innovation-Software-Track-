import { Router, type Request, type Response } from 'express';
import multer from 'multer';
import { HttpError, ah, ok } from '../../lib/http.js';
import { MAX_UPLOAD_BYTES } from '../../lib/constants.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import { ACCEPTED_TYPES, saveImage } from './service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ACCEPTED_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, 'UPLOAD_INVALID', 'Only JPEG, PNG, WebP, GIF or AVIF images are allowed.'));
  },
});

export const uploadsRouter = Router();

/** multipart/form-data with a single field named "file". */
uploadsRouter.post(
  '/uploads/image',
  writeLimiter,
  upload.single('file'),
  ah(async (req: Request, res: Response) => {
    if (!req.file) throw new HttpError(400, 'UPLOAD_INVALID', 'Attach an image in a field named "file".');
    ok(res, await saveImage(req.file.buffer), 201);
  }),
);
