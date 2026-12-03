import { Request, Response, NextFunction } from 'express';
import { verifyAdminToken, AdminJwtPayload } from '../utils/jwt.js';
import { ApiError } from '../utils/api-error.js';
import { ENV } from '../config/env.js';

export interface AuthenticatedAdminRequest extends Request {
  admin?: AdminJwtPayload;
}

export type AdminAuthenticatedRequest = AuthenticatedAdminRequest;

export function requireAdminAuth(allowedRoles?: string[]) {
  return (req: AuthenticatedAdminRequest, _res: Response, next: NextFunction) => {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies[ENV.ADMIN_COOKIE_NAME]) {
      token = req.cookies[ENV.ADMIN_COOKIE_NAME];
    }

    if (!token) {
      return next(ApiError.unauthorized('Administrator authentication required'));
    }

    const payload = verifyAdminToken(token);
    if (!payload) {
      return next(ApiError.unauthorized('Invalid or expired administrator token'));
    }

    // Security Check: Strictly prevent regular user tokens from masquerading as admins
    if (!payload.adminId || payload.role === 'USER') {
      return next(ApiError.forbidden('Administrator privileges required'));
    }

    if (allowedRoles && allowedRoles.length > 0) {
      if (!allowedRoles.includes(payload.role) && payload.role !== 'SUPER_ADMIN') {
        return next(
          ApiError.forbidden(
            `Insufficient permissions. Required roles: ${allowedRoles.join(', ')}`
          )
        );
      }
    }

    req.admin = payload;
    next();
  };
}

export const authenticateAdmin = requireAdminAuth();
