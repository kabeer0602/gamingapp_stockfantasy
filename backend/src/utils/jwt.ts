import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { ENV } from '../config/env.js';

export interface UserJwtPayload {
  userId: number;
  uuid?: string;
  username?: string;
  email?: string | null;
  mobile: string;
  role: 'USER';
  accountStatus?: string;
}

export type UserTokenPayload = UserJwtPayload;

export interface AdminJwtPayload {
  adminId: number;
  uuid?: string;
  username?: string;
  email: string;
  role: string;
  name?: string;
  permissions?: string[];
}

export type AdminTokenPayload = AdminJwtPayload;

export function signUserToken(payload: UserJwtPayload): string {
  // 365 days (1 year) persistent login so mobile phone restart/tab close never forces re-login
  return jwt.sign(payload, ENV.JWT_SECRET, { expiresIn: '365d' });
}

export function verifyUserToken(token: string): UserJwtPayload | null {
  try {
    return jwt.verify(token, ENV.JWT_SECRET) as UserJwtPayload;
  } catch (err) {
    return null;
  }
}

export function signAdminToken(payload: AdminJwtPayload): string {
  // 365 days (1 year) persistent admin session
  return jwt.sign(payload, ENV.JWT_SECRET, { expiresIn: '365d' });
}

export function verifyAdminToken(token: string): AdminJwtPayload | null {
  try {
    return jwt.verify(token, ENV.JWT_SECRET) as AdminJwtPayload;
  } catch (err) {
    return null;
  }
}

export function setCookieToken(res: Response, cookieName: string, token: string) {
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: ENV.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 365 * 24 * 60 * 60 * 1000, // 365 Days
    path: '/',
  });
}

export function clearCookieToken(res: Response, cookieName: string) {
  res.clearCookie(cookieName, {
    httpOnly: true,
    secure: ENV.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

export function setUserAuthCookie(res: Response, token: string) {
  setCookieToken(res, ENV.USER_COOKIE_NAME, token);
}

export function clearUserAuthCookie(res: Response) {
  clearCookieToken(res, ENV.USER_COOKIE_NAME);
}

export function setAdminAuthCookie(res: Response, token: string) {
  setCookieToken(res, ENV.ADMIN_COOKIE_NAME, token);
}

export function clearAdminAuthCookie(res: Response) {
  clearCookieToken(res, ENV.ADMIN_COOKIE_NAME);
}
