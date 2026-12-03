import { query, queryOne, execute, withTransaction } from '../config/db.js';
import { TradingBattleRow, BattleParticipantRow, BattlePortfolioItemRow } from '../types/db.types.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export class BattleRepository {
  static async createBattle(data: {
    uuid: string;
    roomCode: string;
    title: string;
    mode: '1v1' | '2v2' | '4v4';
    entryFee: number;
    prizePool: number;
    marketType: 'ALL' | 'STOCKS' | 'CRYPTO';
    durationMinutes: number;
    userId: number;
  }): Promise<number> {
    const res = await execute(
      `INSERT INTO trading_battles (
        uuid, room_code, title, mode, entry_fee, prize_pool, market_type,
        duration_minutes, status, created_by_user_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'WAITING', ?)`,
      [
        data.uuid,
        data.roomCode,
        data.title,
        data.mode,
        data.entryFee,
        data.prizePool,
        data.marketType,
        data.durationMinutes,
        data.userId,
      ]
    );
    return res.insertId;
  }

  static async findById(id: number): Promise<TradingBattleRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT b.*, u.name as creator_name,
              (SELECT COUNT(*) FROM battle_participants p WHERE p.battle_id = b.id) as participants_count
       FROM trading_battles b
       JOIN users u ON u.id = b.created_by_user_id
       WHERE b.id = ?`,
      [id]
    ) as Promise<TradingBattleRow | null>;
  }

  static async findByRoomCode(roomCode: string): Promise<TradingBattleRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT b.*, u.name as creator_name,
              (SELECT COUNT(*) FROM battle_participants p WHERE p.battle_id = b.id) as participants_count
       FROM trading_battles b
       JOIN users u ON u.id = b.created_by_user_id
       WHERE b.room_code = ?`,
      [roomCode]
    ) as Promise<TradingBattleRow | null>;
  }

  static async listBattles(params: {
    mode?: string;
    status?: string;
    userId?: number;
    currentUserId?: number;
    limit?: number;
  }): Promise<TradingBattleRow[]> {
    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.mode) {
      where += ' AND b.mode = ?';
      queryParams.push(params.mode);
    }

    if (params.status) {
      where += ' AND b.status = ?';
      queryParams.push(params.status);
    }

    if (params.userId) {
      where += ' AND EXISTS (SELECT 1 FROM battle_participants bp WHERE bp.battle_id = b.id AND bp.user_id = ?)';
      queryParams.push(params.userId);
    }

    const currentUserId = params.currentUserId || 0;
    const limit = params.limit || 50;

    return query<RowDataPacket>(
      `SELECT b.*, u.name as creator_name,
              (SELECT COUNT(*) FROM battle_participants p WHERE p.battle_id = b.id) as participants_count,
              EXISTS (SELECT 1 FROM battle_participants bp WHERE bp.battle_id = b.id AND bp.user_id = ?) as is_my_battle,
              (SELECT bp.team FROM battle_participants bp WHERE bp.battle_id = b.id AND bp.user_id = ? LIMIT 1) as my_team,
              (SELECT bp.is_ready FROM battle_participants bp WHERE bp.battle_id = b.id AND bp.user_id = ? LIMIT 1) as my_is_ready
       FROM trading_battles b
       JOIN users u ON u.id = b.created_by_user_id
       ${where}
       ORDER BY 
         (CASE WHEN b.status = 'ACTIVE' THEN 1 WHEN b.status = 'WAITING' THEN 2 ELSE 3 END),
         b.created_at DESC
       LIMIT ?`,
      [currentUserId, currentUserId, currentUserId, ...queryParams, limit]
    ) as Promise<TradingBattleRow[]>;
  }

  static async addParticipant(data: {
    battleId: number;
    userId: number;
    team: 'TEAM_A' | 'TEAM_B';
    slotNumber: number;
  }): Promise<number> {
    const res = await execute(
      `INSERT INTO battle_participants (
        battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready
      ) VALUES (?, ?, ?, ?, 100000.00, 100000.00, FALSE)`,
      [data.battleId, data.userId, data.team, data.slotNumber]
    );
    return res.insertId;
  }

  static async getParticipants(battleId: number): Promise<BattleParticipantRow[]> {
    return query<RowDataPacket>(
      `SELECT p.*, u.name as user_name, u.avatar_url as user_avatar, u.mobile as user_mobile
       FROM battle_participants p
       JOIN users u ON u.id = p.user_id
       WHERE p.battle_id = ?
       ORDER BY p.team ASC, p.slot_number ASC`,
      [battleId]
    ) as Promise<BattleParticipantRow[]>;
  }

  static async getParticipant(battleId: number, userId: number): Promise<BattleParticipantRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT * FROM battle_participants WHERE battle_id = ? AND user_id = ?`,
      [battleId, userId]
    ) as Promise<BattleParticipantRow | null>;
  }

  static async setParticipantReady(battleId: number, userId: number, isReady: boolean): Promise<void> {
    const readyAt = isReady ? new Date() : null;
    await execute(
      `UPDATE battle_participants SET is_ready = ?, ready_at = ? WHERE battle_id = ? AND user_id = ?`,
      [isReady, readyAt, battleId, userId]
    );
  }

  static async startBattle(battleId: number, durationMinutes: number): Promise<void> {
    const startedAt = new Date();
    const endsAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);
    await execute(
      `UPDATE trading_battles
       SET status = 'ACTIVE',
           started_at = ?,
           ends_at = ?
       WHERE id = ?`,
      [startedAt, endsAt, battleId]
    );
  }

  static async savePortfolioItems(
    battleId: number,
    participantId: number,
    userId: number,
    items: Array<{
      symbol: string;
      name: string;
      assetType: 'STOCK' | 'CRYPTO';
      buyPrice: number;
      quantity: number;
      allocatedAmount: number;
    }>
  ): Promise<void> {
    await withTransaction(async (conn) => {
      await conn.query(`DELETE FROM battle_portfolio_items WHERE participant_id = ?`, [participantId]);
      for (const it of items) {
        await conn.query(
          `INSERT INTO battle_portfolio_items (
            battle_id, participant_id, user_id, symbol, name, asset_type,
            buy_price, current_price, quantity, allocated_amount
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            battleId,
            participantId,
            userId,
            it.symbol,
            it.name,
            it.assetType,
            it.buyPrice,
            it.buyPrice,
            it.quantity,
            it.allocatedAmount,
          ]
        );
      }
    });
  }

  static async getPortfolio(battleId: number, participantId?: number): Promise<BattlePortfolioItemRow[]> {
    if (participantId) {
      return query<RowDataPacket>(
        `SELECT * FROM battle_portfolio_items WHERE battle_id = ? AND participant_id = ?`,
        [battleId, participantId]
      ) as Promise<BattlePortfolioItemRow[]>;
    }
    return query<RowDataPacket>(
      `SELECT * FROM battle_portfolio_items WHERE battle_id = ?`,
      [battleId]
    ) as Promise<BattlePortfolioItemRow[]>;
  }

  static async updateParticipantMetrics(
    participantId: number,
    currentCapital: number,
    profitAmount: number,
    profitPercentage: number
  ): Promise<void> {
    await execute(
      `UPDATE battle_participants
       SET current_capital = ?, profit_amount = ?, profit_percentage = ?
       WHERE id = ?`,
      [currentCapital, profitAmount, profitPercentage, participantId]
    );
  }

  static async finishBattle(
    battleId: number,
    winnerTeam: 'TEAM_A' | 'TEAM_B' | 'DRAW',
    winnerUserIds: number[]
  ): Promise<void> {
    await execute(
      `UPDATE trading_battles
       SET status = 'COMPLETED',
           winner_team = ?,
           winner_user_ids = ?
       WHERE id = ?`,
      [winnerTeam, JSON.stringify(winnerUserIds), battleId]
    );
  }
}
