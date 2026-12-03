import { query, queryOne } from '../config/db.js';
import { FinancialLedgerRow } from '../types/db.types.js';
import { RowDataPacket } from 'mysql2';

export class LedgerRepository {
  static async getUserLedger(userId: number, limit: number = 50): Promise<FinancialLedgerRow[]> {
    return query<RowDataPacket>(
      `SELECT * FROM financial_ledger
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [userId, limit]
    ) as Promise<FinancialLedgerRow[]>;
  }

  static async getAllLedgerAdmin(params: {
    entryType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ entries: FinancialLedgerRow[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.entryType) {
      where += ' AND l.entry_type = ?';
      queryParams.push(params.entryType);
    }

    if (params.search) {
      where += ' AND (l.transaction_number LIKE ? OR u.name LIKE ? OR u.mobile LIKE ? OR l.description LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s, s);
    }

    const countRes = await queryOne<RowDataPacket>(
      `SELECT COUNT(*) as count
       FROM financial_ledger l
       JOIN users u ON u.id = l.user_id
       ${where}`,
      queryParams
    );

    const total = Number(countRes?.count || 0);

    const entries = await query<RowDataPacket>(
      `SELECT l.*, u.name as user_name, u.mobile as user_mobile
       FROM financial_ledger l
       JOIN users u ON u.id = l.user_id
       ${where}
       ORDER BY l.created_at DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    ) as FinancialLedgerRow[];

    return { entries, total };
  }
}
