import { Response, NextFunction } from 'express';
import { AdminRepository } from '../repositories/admin.repository.js';
import { UserRepository } from '../repositories/user.repository.js';
import { SettingsRepository } from '../repositories/settings.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';

export class AdminController {
  static async getDashboardKPIs(_req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const kpis = await AdminRepository.getDashboardKPIs();
      return sendSuccess(res, kpis);
    } catch (err) {
      next(err);
    }
  }

  static async getDashboardAnalytics(_req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const analytics = await AdminRepository.getDashboardAnalytics();
      return sendSuccess(res, analytics);
    } catch (err) {
      next(err);
    }
  }

  static async getAuditLogs(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const search = req.query.search as string;

      const result = await AdminRepository.getAuditLogs({ page, limit, search });
      return sendSuccess(res, result.logs, 'Audit logs fetched', 200, {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      });
    } catch (err) {
      next(err);
    }
  }

  static async getAllUsers(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 15;
      const kycStatus = req.query.kycStatus as string;
      const accountStatus = req.query.accountStatus as string;
      const search = req.query.search as string;

      const result = await UserRepository.getAllUsers({ page, limit, kycStatus, accountStatus, search });
      return sendSuccess(res, result.users, 'Users fetched', 200, {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      });
    } catch (err) {
      next(err);
    }
  }

  static async getUserById(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id, 10);
      const user = await UserRepository.findById(id);
      if (!user) throw ApiError.notFound('User not found');
      const balance = await UserRepository.getBalance(id);

      return sendSuccess(res, { user, balance });
    } catch (err) {
      next(err);
    }
  }

  static async updateUserStatus(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id, 10);
      const { accountStatus, kycStatus } = req.body;

      if (accountStatus) {
        await UserRepository.updateAccountStatus(id, accountStatus);
      }
      if (kycStatus) {
        await UserRepository.updateKycStatus(id, kycStatus);
      }

      return sendSuccess(res, { updated: true }, 'User status updated successfully');
    } catch (err) {
      next(err);
    }
  }

  static async getSettings(_req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const rows = await SettingsRepository.getAllSettings();
      const settingsMap: Record<string, string> = {};
      for (const r of rows) {
        settingsMap[r.setting_key] = r.setting_value;
      }
      return sendSuccess(res, settingsMap);
    } catch (err) {
      next(err);
    }
  }

  static async updateSettings(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const settings = req.body;
      await SettingsRepository.updateBatch(settings);
      return sendSuccess(res, { updated: true }, 'Application settings updated successfully');
    } catch (err) {
      next(err);
    }
  }


  // --- CreativeAi Cyber Sentinel AI Endpoints ---
  static async toggleSentinel(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { enabled } = req.body;
      const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
      const newState = typeof enabled === 'boolean' ? enabled : !CyberSentinelService.getIsEnabled();
      await CyberSentinelService.setEnabled(newState);
      return sendSuccess(
        res,
        { enabled: newState, status: newState ? 'ACTIVE_GUARDING' : 'OFFLINE' },
        `Cyber Sentinel AI is now ${newState ? 'Armed & Guarding' : 'Paused & Offline'}`
      );
    } catch (err) {
      next(err);
    }
  }

  static async getSentinelStats(_req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
      const stats = await CyberSentinelService.getThreatStats();
      return sendSuccess(res, stats);
    } catch (err) {
      next(err);
    }
  }

  static async getSentinelLogs(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const data = await CyberSentinelService.getThreatLogs(page, limit);
      return sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async blockIp(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { ip, reason = 'Manually blacklisted by Administrator' } = req.body;
      if (!ip) throw ApiError.badRequest('IP address is required');
      const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
      await CyberSentinelService.blockIp(ip, reason);
      return sendSuccess(res, { blocked: true, ip }, `IP ${ip} blacklisted successfully`);
    } catch (err) {
      next(err);
    }
  }

  static async unblockIp(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { ip } = req.body;
      if (!ip) throw ApiError.badRequest('IP address is required');
      const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
      await CyberSentinelService.unblockIp(ip);
      return sendSuccess(res, { unblocked: true, ip }, `IP ${ip} unblocked successfully`);
    } catch (err) {
      next(err);
    }
  }

  static async terminateSuspiciousUser(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = parseInt(req.params.id, 10);
      if (!userId) throw ApiError.badRequest('Valid user ID is required');
      const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
      const result = await CyberSentinelService.terminateUser(userId, req.admin?.adminId);
      return sendSuccess(res, result, result.message);
    } catch (err) {
      next(err);
    }
  }

  static async freezeSuspiciousUser(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = parseInt(req.params.id, 10);
      if (!userId) throw ApiError.badRequest('Valid user ID is required');
      const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
      const result = await CyberSentinelService.freezeUser(userId);
      return sendSuccess(res, result, result.message);
    } catch (err) {
      next(err);
    }
  }

  static async resolveThreat(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const threatId = parseInt(req.params.id, 10);
      if (!threatId) throw ApiError.badRequest('Valid threat ID is required');
      const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
      await CyberSentinelService.resolveThreat(threatId);
      return sendSuccess(res, { resolved: true }, 'Threat marked as resolved');
    } catch (err) {
      next(err);
    }
  }
}

