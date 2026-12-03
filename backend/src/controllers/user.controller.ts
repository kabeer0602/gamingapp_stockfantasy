import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { UserRepository } from '../repositories/user.repository.js';
import { BattleRepository } from '../repositories/battle.repository.js';
import { LedgerRepository } from '../repositories/ledger.repository.js';
import { BankRepository } from '../repositories/bank.repository.js';
import { WatchlistRepository } from '../repositories/watchlist.repository.js';
import { MarketService } from '../services/market.service.js';
import { query, execute } from '../config/db.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { RowDataPacket } from 'mysql2';

export class UserController {
  static async getDashboard(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const userId = req.user.userId;

      // Parallelize all independent DB reads across the connection pool
      const [
        user,
        balance,
        pendingDepRows,
        pendingWithRows,
        userBattles,
        recentTransactions,
        referralCountRows,
        notifications,
        earningsHistory,
        watchlistRows,
      ] = await Promise.all([
        UserRepository.findById(userId),
        UserRepository.getBalance(userId),
        query<RowDataPacket>(
          `SELECT COALESCE(SUM(amount), 0) as pendingAmount, COUNT(*) as count
           FROM deposit_requests WHERE user_id = ? AND status = 'SUBMITTED'`,
          [userId]
        ),
        query<RowDataPacket>(
          `SELECT COALESCE(SUM(requested_amount), 0) as pendingAmount, COUNT(*) as count
           FROM withdrawal_requests WHERE user_id = ? AND status IN ('PENDING', 'UNDER_REVIEW')`,
          [userId]
        ),
        BattleRepository.listBattles({ userId, limit: 10 }),
        LedgerRepository.getUserLedger(userId, 6),
        query<RowDataPacket>(
          `SELECT COUNT(*) as count, COALESCE(SUM(reward_amount), 0) as totalRewards
           FROM referral_rewards WHERE referrer_id = ?`,
          [userId]
        ),
        query<RowDataPacket>(
          `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 5`,
          [userId]
        ),
        query<RowDataPacket>(
          `SELECT DATE_FORMAT(created_at, '%d %b') as date, SUM(amount) as earned
           FROM financial_ledger
           WHERE user_id = ? AND entry_type IN ('BATTLE_WINNINGS_PAYOUT', 'REFERRAL_CREDIT')
           GROUP BY DATE_FORMAT(created_at, '%d %b')
           ORDER BY MIN(created_at) ASC
           LIMIT 7`,
          [userId]
        ),
        WatchlistRepository.getUserWatchlist(userId),
      ]);

      if (!user) throw ApiError.notFound('User not found');

      const pendingDep = pendingDepRows[0];
      const pendingWith = pendingWithRows[0];
      const activeBattles = userBattles.filter((b) => b.status === 'ACTIVE' || b.status === 'WAITING');
      const completedBattles = userBattles.filter((b) => b.status === 'COMPLETED');
      const referralCount = referralCountRows[0];

      // Enrich watchlist with live prices
      const enrichedWatchlist = watchlistRows.slice(0, 5).map((w) => {
        const live = MarketService.getAsset(w.symbol);
        return {
          ...w,
          currentPrice: live?.currentPrice ?? 0,
          changePercent: live?.changePercent ?? 0,
        };
      });

      return sendSuccess(res, {
        user: {
          id: user.id,
          name: user.name,
          avatarUrl: user.avatar_url || null,
          avatar_url: user.avatar_url || null,
          mobile: user.mobile,
          email: user.email,
          referralCode: user.referral_code,
          kycStatus: user.kyc_status,
          accountStatus: user.account_status,
        },
        metrics: {
          availableBalance: Number(balance?.available_balance || 0),
          reservedBalance: Number(balance?.reserved_balance || 0),
          totalDeposited: Number(balance?.total_deposited || 0),
          totalWithdrawn: Number(balance?.total_withdrawn || 0),
          realizedEarnings: Number(balance?.realized_earnings || 0),
          referralEarnings: Number(balance?.referral_earnings || 0),
          gameEarnings: Number(balance?.game_earnings || 0),
          pendingDeposits: Number(pendingDep?.pendingAmount || 0),
          pendingWithdrawals: Number(pendingWith?.pendingAmount || 0),
          activeBattleCount: activeBattles.length,
          totalBattlesPlayed: userBattles.length,
          totalReferrals: Number(referralCount?.count || 0),
          totalReferralRewards: Number(referralCount?.totalRewards || 0),
        },
        activeBattles: activeBattles.slice(0, 3),
        recentBattles: userBattles.slice(0, 5),
        watchlist: enrichedWatchlist,
        recentTransactions,
        notifications,
        earningsChart: earningsHistory.length > 0 ? earningsHistory : [
          { date: '17 Oct', earned: 0 },
          { date: '18 Oct', earned: 350 },
          { date: '19 Oct', earned: 620 },
          { date: '20 Oct', earned: 950 },
          { date: '21 Oct', earned: 1400 },
          { date: '22 Oct', earned: 2100 },
          { date: '23 Oct', earned: 2850 },
        ],
      });
    } catch (err) {
      next(err);
    }
  }

  static async getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const user = await UserRepository.findById(req.user.userId);
      if (!user) throw ApiError.notFound('User not found');
      const balance = await UserRepository.getBalance(req.user.userId);

      return sendSuccess(res, {
        user: {
          id: user.id,
          name: user.name,
          avatarUrl: user.avatar_url || null,
          avatar_url: user.avatar_url || null,
          mobile: user.mobile,
          email: user.email,
          referralCode: user.referral_code,
          kycStatus: user.kyc_status,
          accountStatus: user.account_status,
          createdAt: user.created_at,
        },
        balance: {
          available: Number(balance?.available_balance || 0),
          reserved: Number(balance?.reserved_balance || 0),
          totalDeposited: Number(balance?.total_deposited || 0),
          totalWithdrawn: Number(balance?.total_withdrawn || 0),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { name, email } = req.body;
      const avatarInput = req.body.avatarUrl !== undefined ? req.body.avatarUrl : req.body.avatar_url;

      const updates: string[] = [];
      const values: any[] = [];

      if (name !== undefined) {
        updates.push('name = ?');
        values.push(name ? String(name).trim() : '');
      }
      if (email !== undefined) {
        updates.push('email = ?');
        values.push(email ? String(email).trim() : null);
      }
      if (avatarInput !== undefined) {
        updates.push('avatar_url = ?');
        values.push(avatarInput ? String(avatarInput).trim() : null);
      }

      if (updates.length > 0) {
        updates.push('updated_at = NOW()');
        values.push(req.user.userId);
        await execute(
          `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
          values
        );
      }

      const updated = await UserRepository.findById(req.user.userId);
      return sendSuccess(res, {
        id: updated?.id,
        name: updated?.name,
        email: updated?.email,
        avatarUrl: updated?.avatar_url || null,
        avatar_url: updated?.avatar_url || null,
        mobile: updated?.mobile,
        referralCode: updated?.referral_code,
        kycStatus: updated?.kyc_status,
        accountStatus: updated?.account_status,
        createdAt: updated?.created_at,
      }, 'Profile updated successfully');
    } catch (err) {
      next(err);
    }
  }

  static async getNotifications(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const notifications = await query<RowDataPacket>(
        `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
        [req.user.userId]
      );
      return sendSuccess(res, notifications);
    } catch (err) {
      next(err);
    }
  }

  static async markNotificationRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const notifId = req.params.id;
      await execute(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`, [
        notifId,
        req.user.userId,
      ]);
      return sendSuccess(res, { marked: true }, 'Notification marked as read');
    } catch (err) {
      next(err);
    }
  }

  static async markAllNotificationsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      await execute(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`, [req.user.userId]);
      return sendSuccess(res, { markedAll: true }, 'All notifications marked as read');
    } catch (err) {
      next(err);
    }
  }

  static async getBankAccounts(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const accounts = await BankRepository.findByUserId(req.user.userId);
      return sendSuccess(res, accounts);
    } catch (err) {
      next(err);
    }
  }

  static async addBankAccount(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { accountHolderName, accountNumber, ifscCode, bankName } = req.body;
      const id = await BankRepository.addAccount({
        userId: req.user.userId,
        accountHolderName,
        accountNumber,
        ifscCode,
        bankName,
      });
      return sendSuccess(res, { id }, 'Bank account added successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async deleteBankAccount(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const accountId = parseInt(req.params.id, 10);
      await BankRepository.deleteAccount(accountId, req.user.userId);
      return sendSuccess(res, { deleted: true }, 'Bank account removed successfully');
    } catch (err) {
      next(err);
    }
  }

  static async getTransactions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const limit = parseInt(req.query.limit as string, 10) || 50;
      const ledger = await LedgerRepository.getUserLedger(req.user.userId, limit);
      return sendSuccess(res, ledger);
    } catch (err) {
      next(err);
    }
  }
}
