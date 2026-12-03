import { Response, NextFunction } from 'express';
import { KycRepository } from '../repositories/kyc.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';

export class KycController {
  static async getUserKyc(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const kyc = await KycRepository.findByUserId(req.user.userId);
      return sendSuccess(res, kyc);
    } catch (err) {
      next(err);
    }
  }

  static async submitKyc(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { fullName, dob, address, docType, docNumber, frontImageUrl, backImageUrl } = req.body;
      await KycRepository.submitKyc({
        userId: req.user.userId,
        fullName,
        dob,
        address,
        docType,
        docNumber,
        frontImageUrl,
        backImageUrl,
      });
      return sendSuccess(res, { submitted: true }, 'KYC documents submitted for review successfully');
    } catch (err) {
      next(err);
    }
  }

  static async adminGetAllKyc(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 15;
      const status = req.query.status as string;
      const search = req.query.search as string;

      const result = await KycRepository.getAllKycAdmin({ page, limit, status, search });
      return sendSuccess(res, result.submissions, 'KYC records fetched', 200, {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      });
    } catch (err) {
      next(err);
    }
  }

  static async adminReviewKyc(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const kycId = parseInt(req.params.id, 10);
      const { decision, rejectionReason } = req.body;

      await KycRepository.reviewKyc(
        kycId,
        req.admin.adminId,
        req.admin.name || req.admin.username || 'Admin',
        decision,
        rejectionReason
      );

      return sendSuccess(res, { reviewed: true }, `KYC verification marked as ${decision}`);
    } catch (err) {
      next(err);
    }
  }
}
