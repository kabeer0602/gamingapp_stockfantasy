import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service.js';
import { UserRepository } from '../repositories/user.repository.js';
import { AdminRepository } from '../repositories/admin.repository.js';
import { queryOne } from '../config/db.js';
import { RowDataPacket } from 'mysql2';
import { setUserAuthCookie, setAdminAuthCookie, clearUserAuthCookie, clearAdminAuthCookie } from '../utils/jwt.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';

export class AuthController {
  static async checkUsername(req: Request, res: Response, next: NextFunction) {
    try {
      const raw = (req.query.username as string || '').trim().toLowerCase();
      if (!raw) {
        return sendSuccess(res, { available: false, message: 'Username is required', suggestions: [] });
      }

      if (raw.length < 3) {
        return sendSuccess(res, { available: false, message: 'Username must be at least 3 characters', suggestions: [] });
      }

      if (raw.length > 30) {
        return sendSuccess(res, { available: false, message: 'Username cannot exceed 30 characters', suggestions: [] });
      }

      if (!/^[a-zA-Z0-9_]+$/.test(raw)) {
        return sendSuccess(res, { available: false, message: 'Only letters, numbers, and underscores are allowed', suggestions: [] });
      }

      const existing = await UserRepository.findByUsername(raw);
      if (existing) {
        const suggestions = await UserRepository.getAvailableUsernameSuggestions(raw);
        return sendSuccess(res, {
          available: false,
          message: `Username '@${raw}' is already taken`,
          suggestions,
        });
      }

      return sendSuccess(res, {
        available: true,
        message: `Username '@${raw}' is available!`,
        suggestions: [],
      });
    } catch (err) {
      next(err);
    }
  }

  static async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.registerUser(req.body);
      setUserAuthCookie(res, result.token);
      return sendSuccess(res, result, 'Registration successful', 201);
    } catch (err: any) {
      // If username was taken, send back suggestions in the response for UI
      if (err.usernameTaken && err.suggestions) {
        return res.status(400).json({
          success: false,
          message: err.message,
          data: {
            usernameTaken: true,
            suggestions: err.suggestions,
          },
        });
      }
      next(err);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const identifier = (
        req.body.usernameOrEmail ||
        req.body.identifier ||
        req.body.email ||
        req.body.username ||
        req.body.mobile ||
        ''
      ).trim();
      const { password } = req.body;

      if (!identifier) {
        throw ApiError.badRequest('Username or email is required');
      }

      const result = await AuthService.loginUser(identifier, password);
      setUserAuthCookie(res, result.token);
      return sendSuccess(res, result, 'Login successful');
    } catch (err) {
      next(err);
    }
  }

  static async me(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const userId = req.user.userId;

      const [user, balance, notifCountRes] = await Promise.all([
        UserRepository.findById(userId),
        UserRepository.getBalance(userId),
        queryOne<RowDataPacket>(
          `SELECT COUNT(*) as unreadCount FROM notifications WHERE user_id = ? AND is_read = 0`,
          [userId]
        ),
      ]);

      if (!user) throw ApiError.notFound('User not found');

      return sendSuccess(res, {
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          avatarUrl: user.avatar_url || null,
          avatar_url: user.avatar_url || null,
          mobile: user.mobile,
          email: user.email,
          referralCode: user.referral_code,
          kycStatus: 'APPROVED',
          accountStatus: user.account_status,
          role: user.role,
          createdAt: user.created_at,
          unreadNotifications: Number(notifCountRes?.unreadCount || 0),
        },
        balance: {
          available: Number(balance?.available_balance || 0),
          availableBalance: Number(balance?.available_balance || 0),
          reserved: Number(balance?.reserved_balance || 0),
          reservedBalance: Number(balance?.reserved_balance || 0),
          totalDeposited: Number(balance?.total_deposited || 0),
          totalWithdrawn: Number(balance?.total_withdrawn || 0),
          realizedEarnings: Number(balance?.realized_earnings || 0),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async logout(_req: Request, res: Response, next: NextFunction) {
    try {
      clearUserAuthCookie(res);
      return sendSuccess(res, { loggedOut: true }, 'Successfully logged out');
    } catch (err) {
      next(err);
    }
  }

  static async adminLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const { password } = req.body;
      const identifier = req.body.identifier || req.body.emailOrUsername;
      const result = await AuthService.loginAdmin(identifier, password);
      setAdminAuthCookie(res, result.token);
      return sendSuccess(res, result, 'Admin login successful');
    } catch (err) {
      next(err);
    }
  }

  static async adminMe(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const admin = await AdminRepository.findById(req.admin.adminId);
      if (!admin) throw ApiError.notFound('Admin not found');

      return sendSuccess(res, {
        admin: {
          id: admin.id,
          name: admin.name,
          username: admin.username,
          email: admin.email,
          role: admin.role,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async adminLogout(_req: Request, res: Response, next: NextFunction) {
    try {
      clearAdminAuthCookie(res);
      return sendSuccess(res, { loggedOut: true }, 'Admin logged out');
    } catch (err) {
      next(err);
    }
  }

  static async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { currentPassword, newPassword } = req.body;
      await AuthService.changePassword(req.user.userId, currentPassword, newPassword);
      return sendSuccess(res, { updated: true }, 'Password changed successfully');
    } catch (err) {
      next(err);
    }
  }

  static async changePin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { accountPassword, newPin } = req.body;
      await AuthService.changePin(req.user.userId, accountPassword, newPin);
      return sendSuccess(res, { updated: true }, 'Financial PIN updated successfully');
    } catch (err) {
      next(err);
    }
  }
}
