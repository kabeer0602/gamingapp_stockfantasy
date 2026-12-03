import { Response, NextFunction } from 'express';
import { ReferralRepository } from '../repositories/referral.repository.js';
import { UserRepository } from '../repositories/user.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';

export class ReferralController {
  static async getUserReferrals(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const user = await UserRepository.findById(req.user.userId);
      if (!user) throw ApiError.notFound('User not found');

      const summary = await ReferralRepository.getUserReferralSummary(req.user.userId);

      return sendSuccess(res, {
        referralCode: user.referral_code,
        ...summary,
      });
    } catch (err) {
      next(err);
    }
  }

  static async adminGetAllReferrals(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 15;
      const search = req.query.search as string;

      const result = await ReferralRepository.getAllReferralsAdmin({ page, limit, search });
      return sendSuccess(res, result.referrals, 'Referrals fetched', 200, {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      });
    } catch (err) {
      next(err);
    }
  }
}
