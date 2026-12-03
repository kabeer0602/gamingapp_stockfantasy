import { Router } from 'express';
import { StripeController } from '../controllers/stripe.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/create-checkout-session', authenticateUser, StripeController.createDepositSession);
router.post('/verify-session', authenticateUser, StripeController.verifyDepositSession);
router.post('/withdraw-payout', authenticateUser, StripeController.createWithdrawal);

export default router;
