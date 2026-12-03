import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { RegisterSchema, LoginSchema, AdminLoginSchema, ChangePasswordSchema, ChangePinSchema } from '../validation/schemas.js';

import { authLimiter } from '../middleware/rate-limit.middleware.js';

const router = Router();

// Public auth endpoints protected by strict anti-bot and brute-force limiter
router.get('/check-username', AuthController.checkUsername);
router.post('/register', authLimiter, validateBody(RegisterSchema), AuthController.register);
router.post('/login', authLimiter, validateBody(LoginSchema), AuthController.login);
router.post('/logout', AuthController.logout);
router.post('/admin/login', authLimiter, validateBody(AdminLoginSchema), AuthController.adminLogin);
router.post('/admin/logout', AuthController.adminLogout);

// Authenticated session endpoints
router.get('/me', authenticateUser, AuthController.me);
router.post('/password', authenticateUser, validateBody(ChangePasswordSchema), AuthController.changePassword);
router.post('/pin', authenticateUser, validateBody(ChangePinSchema), AuthController.changePin);

export default router;
