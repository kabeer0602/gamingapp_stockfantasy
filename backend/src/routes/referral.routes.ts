import { Router } from 'express';
import { ReferralController } from '../controllers/referral.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateUser);

router.get('/', ReferralController.getUserReferrals);

export default router;
