import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ErrorCode } from '@contract';

/** Throw this anywhere in a request to send `{ error: { code, message } }`. */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode | string,
    message: string,
    public details?: { path: string; message: string }[],
  ) {
    super(message);
  }
}

export const badRequest = (code: ErrorCode, message: string) => new HttpError(400, code, message);
export const unauthorized = (message = 'Please sign in.') => new HttpError(401, 'UNAUTHENTICATED', message);
export const forbidden = (message = 'You do not have permission to do that.', code: ErrorCode = 'FORBIDDEN') =>
  new HttpError(403, code, message);
export const notFound = (what = 'Resource') => new HttpError(404, 'NOT_FOUND', `${what} not found.`);
export const conflict = (code: ErrorCode, message: string) => new HttpError(409, code, message);

/** Send the success envelope. */
export function ok<T>(res: Response, data: T, status = 200) {
  res.status(status).json({ data });
}

/** Wrap async handlers so thrown errors reach the error middleware (Express 4). */
export function ah(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
