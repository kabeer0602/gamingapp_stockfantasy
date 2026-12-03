import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/api-error.js';
import { sendError } from '../utils/api-response.js';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ApiError) {
    if (err.statusCode < 500) {
      console.warn(`[Client Notice ${err.statusCode}]: ${err.message}`);
    } else {
      console.error('[API Error 500+]:', err);
    }
    return sendError(res, err.message, err.statusCode, err.details);
  }

  // Handle MySQL duplicate key error (ER_DUP_ENTRY)
  if (err.code === 'ER_DUP_ENTRY') {
    console.warn(`[Duplicate Entry 409]: ${err.message}`);
    return sendError(
      res,
      'A record with this identifier or unique reference already exists.',
      409
    );
  }

  console.error('[Unhandled Server Error]:', err);

  // Fallback for unexpected errors
  const message =
    process.env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred.'
      : err.message || 'Internal server error';

  return sendError(res, message, 500);
}
