import { Router } from 'express';
import { DepositController } from '../controllers/deposit.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { DepositSubmitSchema } from '../validation/schemas.js';
import { financialLimiter } from '../middleware/rate-limit.middleware.js';

const router = Router();

// Public/authenticated deposit configuration (bank/UPI details)
router.get('/config', DepositController.getConfig);

// User deposit operations protected by financial transaction limiter
router.post('/', authenticateUser, financialLimiter, validateBody(DepositSubmitSchema), DepositController.submitDeposit);
router.get('/', authenticateUser, DepositController.getUserDeposits);

export default router;
