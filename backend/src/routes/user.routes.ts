import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { AnnouncementController } from '../controllers/announcement.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { BankAccountSchema } from '../validation/schemas.js';

const router = Router();

router.use(authenticateUser);

router.get('/dashboard', UserController.getDashboard);
router.get('/profile', UserController.getProfile);
router.put('/profile', UserController.updateProfile);
router.get('/notifications', UserController.getNotifications);
router.put('/notifications', UserController.markAllNotificationsRead);
router.put('/notifications/:id/read', UserController.markNotificationRead);
router.get('/bank-accounts', UserController.getBankAccounts);
router.post('/bank-accounts', validateBody(BankAccountSchema), UserController.addBankAccount);
router.delete('/bank-accounts/:id', UserController.deleteBankAccount);
router.get('/transactions', UserController.getTransactions);

// Announcements & Broadcasts
router.get('/announcements/popups', AnnouncementController.userGetActivePopups);
router.get('/announcements', AnnouncementController.userGetActiveAnnouncements);

export default router;
