import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { AdminController } from '../controllers/admin.controller.js';
import { BattleController } from '../controllers/battle.controller.js';
import { DepositController } from '../controllers/deposit.controller.js';
import { WithdrawalController } from '../controllers/withdrawal.controller.js';
import { SupportController } from '../controllers/support.controller.js';
import { ReferralController } from '../controllers/referral.controller.js';
import { GameController } from '../controllers/game.controller.js';
import { AnnouncementController } from '../controllers/announcement.controller.js';
import { authenticateAdmin } from '../middleware/admin-auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import {
  AdminLoginSchema,
  AdminReviewDepositSchema,
  AdminReviewWithdrawalSchema,
  TicketReplySchema,
} from '../validation/schemas.js';

const router = Router();

import { authLimiter } from '../middleware/rate-limit.middleware.js';

// Public Admin Authentication Routes (Must be accessible without token, but strictly rate-limited)
router.post('/auth/login', authLimiter, validateBody(AdminLoginSchema), AuthController.adminLogin);
router.post('/auth/logout', AuthController.adminLogout);

// Protect all subsequent admin endpoints
router.use(authenticateAdmin);

// Admin Identity
router.get('/auth/me', AuthController.adminMe);

// Dashboard KPIs & Analytics
router.get('/dashboard/kpis', AdminController.getDashboardKPIs);
router.get('/dashboard/analytics', AdminController.getDashboardAnalytics);
router.get('/audit-logs', AdminController.getAuditLogs);

// User Management
router.get('/users', AdminController.getAllUsers);
router.get('/users/:id', AdminController.getUserById);
router.put('/users/:id/status', AdminController.updateUserStatus);

// Trading Battles Management
router.get('/battles', BattleController.listBattles);
router.get('/battles/:idOrCode', BattleController.getBattle);

// Deposits
router.get('/deposits', DepositController.adminGetAllDeposits);
router.post('/deposits/:id/review', validateBody(AdminReviewDepositSchema), DepositController.adminReviewDeposit);

// Withdrawals
router.get('/withdrawals', WithdrawalController.adminGetAllWithdrawals);
router.post('/withdrawals/:id/review', validateBody(AdminReviewWithdrawalSchema), WithdrawalController.adminReviewWithdrawal);

// Support
router.get('/support', SupportController.adminGetAllTickets);
router.get('/support/:id', SupportController.adminGetTicketById);
router.post('/support/:id/reply', validateBody(TicketReplySchema), SupportController.adminReplyTicket);

// Referrals
router.get('/referrals', ReferralController.adminGetAllReferrals);

// Settings
router.get('/settings', AdminController.getSettings);
router.put('/settings', AdminController.updateSettings);

// Games & Rewards Management
router.get('/games/logs', GameController.adminGetLogs);

// Announcements & Broadcasts
router.get('/announcements', AnnouncementController.adminGetAllAnnouncements);
router.post('/announcements', AnnouncementController.adminCreateAnnouncement);
router.put('/announcements/:id/status', AnnouncementController.adminToggleStatus);
router.delete('/announcements/:id', AnnouncementController.adminDeleteAnnouncement);

// Cyber Sentinel AI Security & Threat Center
router.get('/sentinel/stats', AdminController.getSentinelStats);
router.post('/sentinel/toggle', AdminController.toggleSentinel);
router.get('/sentinel/logs', AdminController.getSentinelLogs);
router.post('/sentinel/block-ip', AdminController.blockIp);
router.post('/sentinel/unblock-ip', AdminController.unblockIp);
router.post('/sentinel/user/:id/terminate', AdminController.terminateSuspiciousUser);
router.post('/sentinel/user/:id/freeze', AdminController.freezeSuspiciousUser);
router.post('/sentinel/logs/:id/resolve', AdminController.resolveThreat);

import { CricketAdminController } from '../controllers/cricket-admin.controller.js';

// Cricket Auction Arena Administration
router.get('/cricket/tournaments', CricketAdminController.adminListTournaments);
router.put('/cricket/tournaments/:id/status', CricketAdminController.adminUpdateTournamentStatus);
router.get('/cricket/players', CricketAdminController.adminListPlayers);
router.post('/cricket/players', CricketAdminController.adminCreatePlayer);
router.post('/cricket/players/:id/refresh-form', CricketAdminController.adminRefreshPlayerForm);
router.get('/cricket/settings', CricketAdminController.adminGetSettings);
router.put('/cricket/settings', CricketAdminController.adminUpdateSettings);
router.get('/cricket/audit-logs', CricketAdminController.adminGetAuditLogs);

export default router;
