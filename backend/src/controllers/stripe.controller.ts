import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { StripeService } from '../services/stripe.service.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class StripeController {
  static async createDepositSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { amount, currency } = req.body;
      const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;

      const session = await StripeService.createDepositSession({
        userId: req.user.userId,
        amount: Number(amount),
        currency,
        origin,
      });

      return sendSuccess(res, session, 'Stripe session created');
    } catch (err) {
      next(err);
    }
  }

  static async verifyDepositSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { sessionId } = req.body;
      if (!sessionId) throw ApiError.badRequest('Session ID is required');

      const result = await StripeService.verifyAndCreditDeposit(sessionId, req.user.userId);
      return sendSuccess(res, result, 'Deposit verified and credited!');
    } catch (err) {
      next(err);
    }
  }

  static async createWithdrawal(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { amount, destinationAccount } = req.body;

      const result = await StripeService.createWithdrawalPayout({
        userId: req.user.userId,
        amount: Number(amount),
        destinationAccount,
      });

      return sendSuccess(res, result, 'Withdrawal processed successfully');
    } catch (err) {
      next(err);
    }
  }
}
