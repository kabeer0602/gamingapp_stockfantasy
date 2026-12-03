import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import depositRoutes from './deposit.routes.js';
import withdrawalRoutes from './withdrawal.routes.js';
import referralRoutes from './referral.routes.js';
import supportRoutes from './support.routes.js';
import adminRoutes from './admin.routes.js';
import uploadRoutes from './upload.routes.js';
import rewardsRoutes from './rewards.routes.js';
import marketRoutes from './market.routes.js';
import watchlistRoutes from './watchlist.routes.js';
import battleRoutes from './battle.routes.js';
import friendRoutes from './friend.routes.js';
import chatRoutes from './chat.routes.js';
import stripeRoutes from './stripe.routes.js';
import cricketRoutes from './cricket.routes.js';
import { sendSuccess } from '../utils/api-response.js';

const router = Router();

router.get('/health', async (_req, res) => {
  const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
  return sendSuccess(res, {
    status: 'ONLINE',
    service: 'CreativeAi Trading Battles & Cricket Auction Platform API',
    sentinelArmed: CyberSentinelService.getIsEnabled(),
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

router.get('/security/shield-status', async (_req, res) => {
  const { CyberSentinelService } = await import('../services/cyber-sentinel.service.js');
  const isArmed = CyberSentinelService.getIsEnabled();
  return sendSuccess(res, {
    armed: isArmed,
    antiInspect: isArmed,
    consoleCloaking: isArmed,
    domProtection: isArmed,
    debuggerTrap: isArmed,
    timestamp: new Date().toISOString(),
  });
});

// Authentication & Core Accounts
router.use('/auth', authRoutes);
router.use('/user', userRoutes);
router.use('/admin', adminRoutes);

// Games & Arenas
router.use('/market', marketRoutes);
router.use('/watchlist', watchlistRoutes);
router.use('/battles', battleRoutes);
router.use('/cricket', cricketRoutes);
router.use('/friends', friendRoutes);
router.use('/chat', chatRoutes);

// Funds, Stripe & Banking
router.use('/stripe', stripeRoutes);
router.use('/deposits', depositRoutes);
router.use('/withdrawals', withdrawalRoutes);

// Growth, Support & Utilities
router.use('/referrals', referralRoutes);
router.use('/support', supportRoutes);
router.use('/upload', uploadRoutes);
router.use('/uploads', uploadRoutes);
router.use('/rewards', rewardsRoutes);

export default router;
