import { query, queryOne } from '../config/db.js';
import { RowDataPacket } from 'mysql2';

export class ReferralRepository {
  static async getUserReferralSummary(userId: number) {
    const rewards = await query<RowDataPacket>(
      `SELECT r.*, u.name as referee_name, u.mobile as referee_mobile, u.kyc_status as referee_kyc, u.created_at as referee_joined
       FROM referral_rewards r
       JOIN users u ON u.id = r.referee_id
       WHERE r.referrer_id = ?
       ORDER BY r.created_at DESC`,
      [userId]
    );

    const creditedTotal = rewards
      .filter((r: any) => r.status === 'CREDITED')
      .reduce((sum: number, r: any) => sum + Number(r.reward_amount), 0);

    const pendingTotal = rewards
      .filter((r: any) => r.status === 'PENDING')
      .reduce((sum: number, r: any) => sum + Number(r.reward_amount), 0);

    return {
      totalReferred: rewards.length,
      creditedRewards: creditedTotal,
      pendingRewards: pendingTotal,
      referralHistory: rewards,
    };
  }

  static async getAllReferralsAdmin(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ referrals: any[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 15;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.search) {
      where += ' AND (u1.name LIKE ? OR u1.mobile LIKE ? OR u2.name LIKE ? OR u2.mobile LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s, s);
    }

    const countRes = await queryOne<RowDataPacket>(
      `SELECT COUNT(*) as count
       FROM referral_rewards r
       JOIN users u1 ON u1.id = r.referrer_id
       JOIN users u2 ON u2.id = r.referee_id
       ${where}`,
      queryParams
    );

    const total = Number(countRes?.count || 0);

    const referrals = await query<RowDataPacket>(
      `SELECT r.*,
              u1.name as referrer_name, u1.mobile as referrer_mobile, u1.referral_code as referrer_code,
              u2.name as referee_name, u2.mobile as referee_mobile, u2.kyc_status as referee_kyc
       FROM referral_rewards r
       JOIN users u1 ON u1.id = r.referrer_id
       JOIN users u2 ON u2.id = r.referee_id
       ${where}
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { referrals, total };
  }
}
