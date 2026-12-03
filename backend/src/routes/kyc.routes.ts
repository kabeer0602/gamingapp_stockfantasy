import { Router } from 'express';
import { KycController } from '../controllers/kyc.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { KycSubmitSchema } from '../validation/schemas.js';

const router = Router();

router.use(authenticateUser);

router.get('/', KycController.getUserKyc);
router.post('/', validateBody(KycSubmitSchema), KycController.submitKyc);

export default router;
