import { Request, Response, NextFunction } from 'express';
import { DepositService } from '../services/deposit.service.js';
import { DepositRepository } from '../repositories/deposit.repository.js';
import { SettingsRepository } from '../repositories/settings.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';

export class DepositController {
  static async submitDeposit(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { amount, upiTransactionId, screenshotUrl } = req.body;
      const result = await DepositService.submitDeposit({
        userId: req.user.userId,
        amount: Number(amount),
        upiTransactionId,
        screenshotUrl,
      });
      return sendSuccess(res, result, 'Deposit request submitted successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async getUserDeposits(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const deposits = await DepositRepository.getUserDeposits(req.user.userId);
      return sendSuccess(res, deposits);
    } catch (err) {
      next(err);
    }
  }

  static async getConfig(_req: Request, res: Response, next: NextFunction) {
    try {
      const upiId = await SettingsRepository.getByKey('upi_id');
      const upiName = (await SettingsRepository.getByKey('upi_display_name')) || (await SettingsRepository.getByKey('upi_payee_name'));
      const minDeposit = await SettingsRepository.getByKey('min_deposit');
      const maxDeposit = await SettingsRepository.getByKey('max_deposit');
      const qrCodeUrl = (await SettingsRepository.getByKey('qr_code_url')) || (await SettingsRepository.getByKey('upi_qr_url'));
      const instructions = await SettingsRepository.getByKey('deposit_instructions');

      return sendSuccess(res, {
        upiId: upiId || 'creativeai.capital@icici',
        upiDisplayName: upiName || 'CreativeAi Technologies Pvt Ltd',
        minDeposit: minDeposit ? parseFloat(minDeposit) : 500,
        maxDeposit: maxDeposit ? parseFloat(maxDeposit) : 500000,
        qrCodeUrl: qrCodeUrl || '',
        instructions: instructions || 'Make payment to the official UPI ID and submit your 12-digit UTR reference.',
      });
    } catch (err) {
      next(err);
    }
  }

  static async adminGetAllDeposits(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 15;
      const status = req.query.status as string;
      const search = req.query.search as string;

      const result = await DepositRepository.getAllDepositsAdmin({ page, limit, status, search });
      return sendSuccess(res, result.deposits, 'Deposits fetched', 200, {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      });
    } catch (err) {
      next(err);
    }
  }

  static async adminReviewDeposit(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const depositId = parseInt(req.params.id, 10);
      const action = (req.body.action || req.body.status) as 'APPROVED' | 'REJECTED';
      const { rejectionReason } = req.body;

      if (!action || !['APPROVED', 'REJECTED'].includes(action)) {
        throw ApiError.badRequest("Valid action ('APPROVED' or 'REJECTED') is required");
      }

      await DepositService.reviewDeposit(
        depositId,
        req.admin.adminId,
        req.admin.name || req.admin.username || 'Admin',
        action,
        rejectionReason
      );

      return sendSuccess(res, { reviewed: true }, `Deposit request ${action.toLowerCase()} successfully`);
    } catch (err) {
      next(err);
    }
  }
}
