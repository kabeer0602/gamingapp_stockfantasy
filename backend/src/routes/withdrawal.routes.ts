import { Router } from 'express';
import { WithdrawalController } from '../controllers/withdrawal.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { WithdrawalSubmitSchema } from '../validation/schemas.js';
import { financialLimiter } from '../middleware/rate-limit.middleware.js';

const router = Router();

// Public/authenticated withdrawal configuration
router.get('/config', WithdrawalController.getConfig);

// User withdrawal operations protected by financial transaction limiter
router.post('/', authenticateUser, financialLimiter, validateBody(WithdrawalSubmitSchema), WithdrawalController.submitWithdrawal);
router.get('/', authenticateUser, WithdrawalController.getUserWithdrawals);

export default router;
