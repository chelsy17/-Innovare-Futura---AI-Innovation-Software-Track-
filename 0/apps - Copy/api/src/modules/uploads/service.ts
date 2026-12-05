import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import type { UploadedImage } from '@contract';
import { env } from '../../config/env.js';
import { HttpError } from '../../lib/http.js';
import { MAX_IMAGE_EDGE } from '../../lib/constants.js';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

/**
 * Re-encode any accepted image to WebP:
 *  - auto-rotates using EXIF orientation, then drops ALL metadata (EXIF, GPS, ICC)
 *  - fits inside 1600×1600 without enlarging
 * Files go to uploads/<yyyy-mm>/<random>.webp and are served at /uploads/...
 */
export async function saveImage(buffer: Buffer): Promise<UploadedImage> {
  let output: { data: Buffer; info: sharp.OutputInfo };
  try {
    output = await sharp(buffer, { failOn: 'error', animated: false })
      .rotate()
      .resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new HttpError(400, 'UPLOAD_INVALID', 'That file could not be read as an image. Try a JPEG or PNG.');
  }

  const month = new Date().toISOString().slice(0, 7);
  const dir = join(env.uploadDir, month);
  await mkdir(dir, { recursive: true });
  const name = `${randomBytes(12).toString('hex')}.webp`;
  await writeFile(join(dir, name), output.data);

  return { url: `/uploads/${month}/${name}`, width: output.info.width, height: output.info.height };
}
