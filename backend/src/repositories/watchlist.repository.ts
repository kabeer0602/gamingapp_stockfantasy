import { query, queryOne, execute } from '../config/db.js';
import { UserWatchlistRow } from '../types/db.types.js';
import { RowDataPacket } from 'mysql2';

export class WatchlistRepository {
  static async getUserWatchlist(userId: number): Promise<UserWatchlistRow[]> {
    return query<RowDataPacket>(
      `SELECT * FROM user_watchlists WHERE user_id = ? ORDER BY created_at DESC`,
      [userId]
    ) as Promise<UserWatchlistRow[]>;
  }

  static async isWatchlisted(userId: number, symbol: string): Promise<boolean> {
    const row = await queryOne<RowDataPacket>(
      `SELECT id FROM user_watchlists WHERE user_id = ? AND symbol = ?`,
      [userId, symbol]
    );
    return !!row;
  }

  static async addToWatchlist(userId: number, symbol: string, name: string, assetType: 'STOCK' | 'CRYPTO'): Promise<void> {
    await execute(
      `INSERT IGNORE INTO user_watchlists (user_id, symbol, name, asset_type) VALUES (?, ?, ?, ?)`,
      [userId, symbol, name, assetType]
    );
  }

  static async removeFromWatchlist(userId: number, symbol: string): Promise<void> {
    await execute(
      `DELETE FROM user_watchlists WHERE user_id = ? AND symbol = ?`,
      [userId, symbol]
    );
  }
}
