import { query, queryOne, execute, withTransaction } from '../config/db.js';
import { UserGameLogRow } from '../types/db.types.js';
import { RowDataPacket, PoolConnection } from 'mysql2/promise';
import { randomUUID } from 'crypto';

export class GameRepository {
  /**
   * Get all games played by a user on a specific calendar date (YYYY-MM-DD)
   */
  static async getTodayUserPlays(userId: number, dateStr: string): Promise<UserGameLogRow[]> {
    return query<RowDataPacket>(
      `SELECT * FROM user_game_logs 
       WHERE user_id = ? AND play_date = ?`,
      [userId, dateStr]
    ) as Promise<UserGameLogRow[]>;
  }

  /**
   * Count distinct days played by user to compute current level
   */
  static async getUserDistinctPlayDays(userId: number): Promise<number> {
    const res = await queryOne<RowDataPacket>(
      `SELECT COUNT(DISTINCT play_date) as day_count 
       FROM user_game_logs 
       WHERE user_id = ?`,
      [userId]
    );
    return Number(res?.day_count || 0);
  }

  /**
   * Get user's active investment total & plans
   */
  static async getUserActiveInvestment(userId: number): Promise<{
    totalActiveAmount: number;
    totalDailyExpected: number;
    activeOrdersCount: number;
    primaryPlanName: string | null;
  }> {
    const res = await queryOne<RowDataPacket>(
      `SELECT 
         COALESCE(SUM(o.invested_amount), 0) as total_active,
         COALESCE(SUM(o.expected_daily_return), 0) as total_daily,
         COUNT(o.id) as order_count
       FROM investment_orders o
       WHERE o.user_id = ? AND o.status = 'ACTIVE'`,
      [userId]
    );

    const primaryPlan = await queryOne<RowDataPacket>(
      `SELECT p.name 
       FROM investment_orders o
       JOIN investment_plans p ON p.id = o.plan_id
       WHERE o.user_id = ? AND o.status = 'ACTIVE'
       ORDER BY o.invested_amount DESC
       LIMIT 1`,
      [userId]
    );

    return {
      totalActiveAmount: Number(res?.total_active || 0),
      totalDailyExpected: Number(res?.total_daily || 0),
      activeOrdersCount: Number(res?.order_count || 0),
      primaryPlanName: (primaryPlan as any)?.name || null,
    };
  }

  /**
   * Record game completion and atomically credit user balance & ledger
   */
  static async recordGameAndCreditReward(params: {
    userId: number;
    gameId: string;
    gameName: string;
    levelNumber: number;
    playDate: string;
    pointsAwarded: number;
    rewardAmount: number;
    activeInvestment: number;
    multiplier: number;
    metadata?: any;
  }): Promise<{
    logId: number;
    pointsAwarded: number;
    newRewardPoints: number;
    cashEquivalent: number;
  }> {
    return withTransaction(async (conn: PoolConnection) => {
      const recordUuid = randomUUID();

      // 1. Insert game log with points_awarded
      const [insertResult] = await conn.execute(
        `INSERT INTO user_game_logs 
         (uuid, user_id, game_id, game_name, level_number, play_date, reward_amount, points_awarded, active_investment, multiplier, status, metadata_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COMPLETED', ?)`,
        [
          recordUuid,
          params.userId,
          params.gameId,
          params.gameName,
          params.levelNumber,
          params.playDate,
          params.rewardAmount,
          params.pointsAwarded,
          params.activeInvestment,
          params.multiplier,
          params.metadata ? JSON.stringify(params.metadata) : null,
        ]
      );
      const logId = (insertResult as any).insertId;

      // 2. Lock and update user balance: Add reward_points (No direct cash credit; user converts points to cash!)
      const [balanceRows] = await conn.execute<RowDataPacket[]>(
        `SELECT available_balance, realized_earnings, game_earnings, reward_points, total_points_earned 
         FROM user_balances 
         WHERE user_id = ? 
         FOR UPDATE`,
        [params.userId]
      );

      let currentPoints = 0;
      let currentTotalPoints = 0;

      if (balanceRows.length > 0) {
        currentPoints = Number(balanceRows[0].reward_points || 0);
        currentTotalPoints = Number(balanceRows[0].total_points_earned || 0);
      } else {
        await conn.execute(
          `INSERT INTO user_balances (user_id, available_balance, realized_earnings, game_earnings, reward_points, total_points_earned) 
           VALUES (?, 0, 0, 0, 0, 0)`,
          [params.userId]
        );
      }

      const newRewardPoints = currentPoints + params.pointsAwarded;
      const newTotalPoints = currentTotalPoints + params.pointsAwarded;

      await conn.execute(
        `UPDATE user_balances 
         SET reward_points = ?, total_points_earned = ?, updated_at = NOW() 
         WHERE user_id = ?`,
        [newRewardPoints, newTotalPoints, params.userId]
      );

      return {
        logId,
        pointsAwarded: params.pointsAwarded,
        newRewardPoints,
        cashEquivalent: params.rewardAmount,
      };
    });
  }

  /**
   * Admin list of all game plays
   */
  static async getAllGameLogsAdmin(params: {
    page?: number;
    limit?: number;
    search?: string;
    gameId?: string;
  }): Promise<{ logs: UserGameLogRow[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.gameId) {
      where += ' AND g.game_id = ?';
      queryParams.push(params.gameId);
    }

    if (params.search) {
      where += ' AND (u.name LIKE ? OR u.mobile LIKE ? OR g.game_name LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s);
    }

    const countRes = await queryOne<RowDataPacket>(
      `SELECT COUNT(*) as count 
       FROM user_game_logs g
       JOIN users u ON u.id = g.user_id
       ${where}`,
      queryParams
    );
    const total = Number(countRes?.count || 0);

    const logs = await query<RowDataPacket>(
      `SELECT g.*, u.name as user_name, u.mobile as user_mobile 
       FROM user_game_logs g
       JOIN users u ON u.id = g.user_id
       ${where}
       ORDER BY g.created_at DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    ) as UserGameLogRow[];

    return { logs, total };
  }

  /**
   * Get or initialize Candy Crush Saga progress for user
   */
  static async getCandyCrushProgress(userId: number): Promise<{
    currentLevel: number;
    highestLevelUnlocked: number;
    totalStars: number;
    highScore: number;
    totalRewardsEarned: number;
    totalPointsEarned: number;
    levelHistory: Record<string, any>;
  }> {
    let row = await queryOne<RowDataPacket>(
      `SELECT * FROM candy_crush_user_progress WHERE user_id = ?`,
      [userId]
    );

    if (!row) {
      await execute(
        `INSERT INTO candy_crush_user_progress 
         (user_id, current_level, highest_level_unlocked, total_stars, high_score, total_points_earned, total_rewards_earned, level_history)
         VALUES (?, 1, 1, 0, 0, 0, 0.0000, '{}')
         ON DUPLICATE KEY UPDATE current_level = current_level`,
        [userId]
      );
      row = await queryOne<RowDataPacket>(
        `SELECT * FROM candy_crush_user_progress WHERE user_id = ?`,
        [userId]
      );
    }

    let history: Record<string, any> = {};
    try {
      if (typeof (row as any)?.level_history === 'string') {
        history = JSON.parse((row as any).level_history);
      } else if (typeof (row as any)?.level_history === 'object' && (row as any)?.level_history !== null) {
        history = (row as any).level_history;
      }
    } catch (e) {
      history = {};
    }

    return {
      currentLevel: Number((row as any)?.current_level || 1),
      highestLevelUnlocked: Number((row as any)?.highest_level_unlocked || 1),
      totalStars: Number((row as any)?.total_stars || 0),
      highScore: Number((row as any)?.high_score || 0),
      totalRewardsEarned: Number((row as any)?.total_rewards_earned || 0),
      totalPointsEarned: Number((row as any)?.total_points_earned || 0),
      levelHistory: history,
    };
  }

  /**
   * Complete Candy Crush level, unlock next level, and atomically credit cash reward
   */
  static async completeCandyCrushLevel(params: {
    userId: number;
    level: number;
    score: number;
    stars: number;
    pointsAwarded: number;
    rewardAmount: number;
    activeInvestment: number;
    metadata?: any;
  }): Promise<{
    newLevel: number;
    pointsAwarded: number;
    newRewardPoints: number;
    cashEquivalent: number;
    totalStars: number;
  }> {
    return withTransaction(async (conn: PoolConnection) => {
      // 1. Fetch current progress
      const [progRows] = await conn.execute<RowDataPacket[]>(
        `SELECT * FROM candy_crush_user_progress WHERE user_id = ? FOR UPDATE`,
        [params.userId]
      );

      let currentUnlocked = 1;
      let totalStars = 0;
      let highScore = 0;
      let totalPoints = 0;
      let levelHistory: Record<string, any> = {};

      if (progRows.length > 0) {
        currentUnlocked = Number(progRows[0].highest_level_unlocked || 1);
        totalStars = Number(progRows[0].total_stars || 0);
        highScore = Number(progRows[0].high_score || 0);
        totalPoints = Number(progRows[0].total_points_earned || 0);
        try {
          levelHistory = typeof progRows[0].level_history === 'string'
            ? JSON.parse(progRows[0].level_history)
            : (progRows[0].level_history || {});
        } catch {}
      }

      const prevStarsForLevel = levelHistory[params.level]?.stars || 0;
      const additionalStars = Math.max(0, params.stars - prevStarsForLevel);
      const newTotalStars = totalStars + additionalStars;
      const newHighScore = Math.max(highScore, params.score);
      const nextLevelUnlocked = Math.max(currentUnlocked, params.level + 1);
      const newTotalPoints = totalPoints + params.pointsAwarded;

      levelHistory[params.level] = {
        stars: Math.max(prevStarsForLevel, params.stars),
        highScore: Math.max(levelHistory[params.level]?.highScore || 0, params.score),
        points: params.pointsAwarded,
        lastReward: params.rewardAmount,
        completedAt: new Date().toISOString(),
      };

      // 2. Update progress table
      if (progRows.length > 0) {
        await conn.execute(
          `UPDATE candy_crush_user_progress SET
            current_level = ?,
            highest_level_unlocked = ?,
            total_stars = ?,
            high_score = ?,
            total_points_earned = ?,
            total_rewards_earned = total_rewards_earned + ?,
            level_history = ?,
            updated_at = NOW()
           WHERE user_id = ?`,
          [
            params.level + 1,
            nextLevelUnlocked,
            newTotalStars,
            newHighScore,
            newTotalPoints,
            params.rewardAmount,
            JSON.stringify(levelHistory),
            params.userId,
          ]
        );
      } else {
        await conn.execute(
          `INSERT INTO candy_crush_user_progress 
           (user_id, current_level, highest_level_unlocked, total_stars, high_score, total_points_earned, total_rewards_earned, level_history)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            params.userId,
            params.level + 1,
            nextLevelUnlocked,
            newTotalStars,
            newHighScore,
            newTotalPoints,
            params.rewardAmount,
            JSON.stringify(levelHistory),
          ]
        );
      }

      // 3. Atomically add reward points to user_balances
      const [balanceRows] = await conn.execute<RowDataPacket[]>(
        `SELECT reward_points, total_points_earned FROM user_balances WHERE user_id = ? FOR UPDATE`,
        [params.userId]
      );

      let currentPts = 0;
      let currentTotalPts = 0;

      if (balanceRows.length > 0) {
        currentPts = Number(balanceRows[0].reward_points || 0);
        currentTotalPts = Number(balanceRows[0].total_points_earned || 0);
      } else {
        await conn.execute(
          `INSERT INTO user_balances (user_id, available_balance, realized_earnings, game_earnings, reward_points, total_points_earned) 
           VALUES (?, 0, 0, 0, 0, 0)`,
          [params.userId]
        );
      }

      const newRewardPoints = currentPts + params.pointsAwarded;
      const newTotalPts = currentTotalPts + params.pointsAwarded;

      await conn.execute(
        `UPDATE user_balances 
         SET reward_points = ?, total_points_earned = ?, updated_at = NOW() 
         WHERE user_id = ?`,
        [newRewardPoints, newTotalPts, params.userId]
      );

      return {
        newLevel: params.level + 1,
        pointsAwarded: params.pointsAwarded,
        newRewardPoints,
        cashEquivalent: params.rewardAmount,
        totalStars: newTotalStars,
      };
    });
  }

  /**
   * Fetch current reward points for a user
   */
  static async getUserRewardPoints(userId: number): Promise<{ rewardPoints: number; totalPointsEarned: number }> {
    const res = await queryOne<RowDataPacket>(
      `SELECT reward_points, total_points_earned FROM user_balances WHERE user_id = ?`,
      [userId]
    );
    return {
      rewardPoints: Number(res?.reward_points || 0),
      totalPointsEarned: Number(res?.total_points_earned || 0),
    };
  }

  /**
   * Atomically convert user reward points to cash in main wallet (100 Points = 1 INR)
   */
  static async convertPointsToCash(params: {
    userId: number;
    pointsToConvert: number;
  }): Promise<{
    pointsConverted: number;
    cashCredited: number;
    newRewardPoints: number;
    newAvailableBalance: number;
  }> {
    const { userId, pointsToConvert } = params;

    if (!pointsToConvert || pointsToConvert < 100) {
      throw new Error('Minimum 100 points required for cash conversion (100 Points = ₹1.00).');
    }

    return withTransaction(async (conn: PoolConnection) => {
      const [rows] = await conn.execute<RowDataPacket[]>(
        `SELECT available_balance, realized_earnings, game_earnings, reward_points 
         FROM user_balances 
         WHERE user_id = ? 
         FOR UPDATE`,
        [userId]
      );

      if (rows.length === 0) {
        throw new Error('User balance record not found.');
      }

      const currentPoints = Number(rows[0].reward_points || 0);
      const currentAvailable = Number(rows[0].available_balance || 0);
      const currentRealized = Number(rows[0].realized_earnings || 0);
      const currentGameEarned = Number(rows[0].game_earnings || 0);

      if (currentPoints < pointsToConvert) {
        throw new Error(`Insufficient points balance! You have ${currentPoints} points, but requested ${pointsToConvert} points.`);
      }

      // 100 Points = ₹1.00
      const cashCredited = Number((pointsToConvert / 100).toFixed(2));
      const newRewardPoints = currentPoints - pointsToConvert;
      const newAvailable = currentAvailable + cashCredited;
      const newRealized = currentRealized + cashCredited;
      const newGameEarned = currentGameEarned + cashCredited;

      // 1. Update user_balances
      await conn.execute(
        `UPDATE user_balances 
         SET available_balance = ?, realized_earnings = ?, game_earnings = ?, reward_points = ?, updated_at = NOW() 
         WHERE user_id = ?`,
        [newAvailable, newRealized, newGameEarned, newRewardPoints, userId]
      );

      // 2. Record in points_conversions table
      const conversionUuid = randomUUID();
      await conn.execute(
        `INSERT INTO points_conversions 
         (uuid, user_id, points_converted, cash_credited, conversion_rate, points_balance_after, cash_balance_after)
         VALUES (?, ?, ?, ?, 100, ?, ?)`,
        [conversionUuid, userId, pointsToConvert, cashCredited, newRewardPoints, newAvailable]
      );

      // 3. Record in financial_ledger
      const transactionNumber = `PTC-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
      await conn.execute(
        `INSERT INTO financial_ledger 
         (uuid, transaction_number, user_id, entry_type, category, amount, balance_after, reference_type, description)
         VALUES (?, ?, ?, 'GAME_REWARD_CREDIT', 'EARNINGS', ?, ?, 'POINTS_CONVERSION', ?)`,
        [
          randomUUID(),
          transactionNumber,
          userId,
          cashCredited,
          newAvailable,
          `Converted ${pointsToConvert} Reward Points to ₹${cashCredited.toFixed(2)} Cash (100 Pts = ₹1)`,
        ]
      );

      return {
        pointsConverted: pointsToConvert,
        cashCredited,
        newRewardPoints,
        newAvailableBalance: newAvailable,
      };
    });
  }

  /**
   * Fetch recent points conversions for a user
   */
  static async getUserPointsConversions(userId: number, limit = 10) {
    return query<RowDataPacket>(
      `SELECT * FROM points_conversions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
      [userId, limit]
    );
  }
}
