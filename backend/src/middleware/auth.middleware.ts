import { Request, Response, NextFunction } from 'express';
import { verifyUserToken, UserJwtPayload } from '../utils/jwt.js';
import { ApiError } from '../utils/api-error.js';
import { ENV } from '../config/env.js';
import { UserRepository } from '../repositories/user.repository.js';

export interface AuthenticatedRequest extends Request {
  user?: UserJwtPayload;
}

export async function requireUserAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && req.cookies[ENV.USER_COOKIE_NAME]) {
    token = req.cookies[ENV.USER_COOKIE_NAME];
  }

  if (!token) {
    return next(ApiError.unauthorized('Authentication token required'));
  }

  const payload = verifyUserToken(token);
  if (!payload || !payload.userId || payload.role !== 'USER') {
    return next(ApiError.unauthorized('Invalid or expired authentication token'));
  }

  try {
    const user = await UserRepository.findById(payload.userId);
    if (!user) {
      res.clearCookie(ENV.USER_COOKIE_NAME, { path: '/' });
      return next(ApiError.unauthorized('User account not found or session expired. Please log in again.'));
    }

    if (user.account_status === 'SUSPENDED') {
      return next(ApiError.forbidden('Your account has been suspended. Please contact support.'));
    }

    req.user = payload;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalUserAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && req.cookies[ENV.USER_COOKIE_NAME]) {
    token = req.cookies[ENV.USER_COOKIE_NAME];
  }

  if (token) {
    const payload = verifyUserToken(token);
    if (payload && payload.userId) {
      try {
        const user = await UserRepository.findById(payload.userId);
        if (user && user.account_status !== 'SUSPENDED') {
          req.user = payload;
        }
      } catch (err) {
        // ignore optional auth error
      }
    }
  }
  next();
}

export const authenticateUser = requireUserAuth;
