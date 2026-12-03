import { query, queryOne } from '../config/db.js';
import { RowDataPacket } from 'mysql2';

export class AdminRepository {
  static async findByUsernameOrEmail(identifier: string): Promise<any | null> {
    return queryOne<RowDataPacket>(
      `SELECT * FROM admin_users WHERE (username = ? OR email = ?) AND is_active = 1`,
      [identifier, identifier]
    );
  }

  static async findById(id: number): Promise<any | null> {
    return queryOne<RowDataPacket>(
      `SELECT * FROM admin_users WHERE id = ? AND is_active = 1`,
      [id]
    );
  }

  static async getDashboardKPIs() {
    const [
      userStats,
      depositStats,
      withdrawalStats,
      battleStats,
      supportStats,
      referralStats,
    ] = await Promise.all([
      queryOne<RowDataPacket>(`
        SELECT
          COUNT(*) as totalUsers,
          SUM(CASE WHEN account_status = 'ACTIVE' THEN 1 ELSE 0 END) as activeUsers,
          SUM(CASE WHEN kyc_status = 'PENDING' THEN 1 ELSE 0 END) as pendingKyc
        FROM users
      `),
      queryOne<RowDataPacket>(`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'APPROVED' THEN amount ELSE 0 END), 0) as totalApprovedDeposits,
          COALESCE(SUM(CASE WHEN status = 'SUBMITTED' THEN amount ELSE 0 END), 0) as pendingDeposits,
          SUM(CASE WHEN status = 'SUBMITTED' THEN 1 ELSE 0 END) as pendingDepositCount
        FROM deposit_requests
      `),
      queryOne<RowDataPacket>(`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'PAID' THEN requested_amount ELSE 0 END), 0) as totalWithdrawalsPaid,
          COALESCE(SUM(CASE WHEN status = 'PENDING' THEN requested_amount ELSE 0 END), 0) as pendingWithdrawals,
          SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pendingWithdrawalCount
        FROM withdrawal_requests
      `),
      queryOne<RowDataPacket>(`
        SELECT
          COUNT(*) as totalBattles,
          SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) as activeBattles,
          SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completedBattles,
          COALESCE(SUM(prize_pool), 0) as totalPrizePool
        FROM trading_battles
      `),
      queryOne<RowDataPacket>(`
        SELECT COUNT(*) as pendingTickets FROM support_tickets WHERE status IN ('OPEN', 'IN_PROGRESS')
      `),
      queryOne<RowDataPacket>(`
        SELECT
          COALESCE(SUM(reward_amount), 0) as totalReferralLiabilities,
          COUNT(*) as totalReferralRecords
        FROM referral_rewards
      `),
    ]);

    return {
      totalUsers: Number(userStats?.totalUsers || 0),
      activeUsers: Number(userStats?.activeUsers || 0),
      pendingKyc: Number(userStats?.pendingKyc || 0),
      totalApprovedDeposits: Number(depositStats?.totalApprovedDeposits || 0),
      pendingDeposits: Number(depositStats?.pendingDeposits || 0),
      pendingDepositCount: Number(depositStats?.pendingDepositCount || 0),
      totalWithdrawalsPaid: Number(withdrawalStats?.totalWithdrawalsPaid || 0),
      pendingWithdrawals: Number(withdrawalStats?.pendingWithdrawals || 0),
      pendingWithdrawalCount: Number(withdrawalStats?.pendingWithdrawalCount || 0),
      totalBattles: Number(battleStats?.totalBattles || 0),
      activeBattles: Number(battleStats?.activeBattles || 0),
      completedBattles: Number(battleStats?.completedBattles || 0),
      totalPrizePool: Number(battleStats?.totalPrizePool || 0),
      pendingTickets: Number(supportStats?.pendingTickets || 0),
      totalReferralLiabilities: Number(referralStats?.totalReferralLiabilities || 0),
    };
  }

  static async getDashboardAnalytics() {
    const [userTrend, battleDistribution, recentActivity] = await Promise.all([
      query<RowDataPacket>(`
        SELECT DATE_FORMAT(created_at, '%d %b') as date, COUNT(*) as count
        FROM users
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        GROUP BY DATE_FORMAT(created_at, '%d %b')
        ORDER BY MIN(created_at) ASC
      `),
      query<RowDataPacket>(`
        SELECT mode, COUNT(*) as count, COALESCE(SUM(prize_pool), 0) as totalPrizePool
        FROM trading_battles
        GROUP BY mode
      `),
      query<RowDataPacket>(`
        SELECT 'DEPOSIT' as type, d.request_number as ref, d.amount, d.status, d.created_at, u.name as user_name
        FROM deposit_requests d
        LEFT JOIN users u ON u.id = d.user_id
        UNION ALL
        SELECT 'WITHDRAWAL' as type, w.request_number as ref, w.requested_amount as amount, w.status, w.created_at, u.name as user_name
        FROM withdrawal_requests w
        LEFT JOIN users u ON u.id = w.user_id
        ORDER BY created_at DESC
        LIMIT 8
      `),
    ]);

    return {
      userTrend,
      battleDistribution,
      recentActivity,
    };
  }

  static async getAuditLogs(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ logs: any[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.search) {
      where += ' AND (admin_name LIKE ? OR action LIKE ? OR target_entity LIKE ? OR target_id LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s, s);
    }

    const countRes = await queryOne<RowDataPacket>(
      `SELECT COUNT(*) as count FROM admin_audit_logs ${where}`,
      queryParams
    );

    const logs = await query<RowDataPacket>(
      `SELECT * FROM admin_audit_logs ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { logs, total: Number(countRes?.count || 0) };
  }
}
