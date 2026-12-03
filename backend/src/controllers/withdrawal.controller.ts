import { Request, Response, NextFunction } from 'express';
import { WithdrawalService } from '../services/withdrawal.service.js';
import { WithdrawalRepository } from '../repositories/withdrawal.repository.js';
import { SettingsRepository } from '../repositories/settings.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';

export class WithdrawalController {
  static async submitWithdrawal(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { bankAccountId, amount, pin } = req.body;
      const result = await WithdrawalService.submitWithdrawal({
        userId: req.user.userId,
        bankAccountId: Number(bankAccountId),
        amount: Number(amount),
        pin,
      });
      return sendSuccess(res, result, 'Withdrawal request placed successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async getUserWithdrawals(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const withdrawals = await WithdrawalRepository.getUserWithdrawals(req.user.userId);
      return sendSuccess(res, withdrawals);
    } catch (err) {
      next(err);
    }
  }

  static async getConfig(_req: Request, res: Response, next: NextFunction) {
    try {
      const minWith = await SettingsRepository.getByKey('min_withdrawal');
      const maxWith = await SettingsRepository.getByKey('max_withdrawal');
      const flatFee = await SettingsRepository.getByKey('withdrawal_fee_flat');
      const pctFee = await SettingsRepository.getByKey('withdrawal_fee_pct');
      const dailyLimit = await SettingsRepository.getByKey('daily_withdrawal_limit');

      return sendSuccess(res, {
        minWithdrawal: minWith ? parseFloat(minWith) : 500,
        maxWithdrawal: maxWith ? parseFloat(maxWith) : 100000,
        flatFee: flatFee ? parseFloat(flatFee) : 15.0,
        percentageFee: pctFee ? parseFloat(pctFee) : 1.0,
        dailyLimit: dailyLimit ? parseFloat(dailyLimit) : 250000,
      });
    } catch (err) {
      next(err);
    }
  }

  static async adminGetAllWithdrawals(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 15;
      const status = req.query.status as string;
      const search = req.query.search as string;

      const result = await WithdrawalRepository.getAllWithdrawalsAdmin({ page, limit, status, search });
      return sendSuccess(res, result.withdrawals, 'Withdrawals fetched', 200, {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      });
    } catch (err) {
      next(err);
    }
  }

  static async adminReviewWithdrawal(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const withdrawalId = parseInt(req.params.id, 10);
      const action = (req.body.action || req.body.status) as 'PAID' | 'REJECTED';
      const { payoutReference, rejectionReason } = req.body;

      if (!action || !['PAID', 'REJECTED'].includes(action)) {
        throw ApiError.badRequest("Valid action ('PAID' or 'REJECTED') is required");
      }

      await WithdrawalService.reviewWithdrawal({
        withdrawalId,
        adminId: req.admin.adminId,
        adminName: req.admin.name || req.admin.username || 'Admin',
        action,
        payoutReference,
        rejectionReason,
      });

      return sendSuccess(res, { reviewed: true }, `Withdrawal request marked as ${action}`);
    } catch (err) {
      next(err);
    }
  }
}
