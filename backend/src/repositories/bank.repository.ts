import { query, queryOne, execute } from '../config/db.js';
import { BankAccountRow } from '../types/db.types.js';
import { maskBankAccount } from '../utils/reference.js';
import { RowDataPacket } from 'mysql2';
import { randomUUID } from 'crypto';

export class BankRepository {
  static async findByUserId(userId: number): Promise<BankAccountRow[]> {
    return query<RowDataPacket>(
      `SELECT * FROM bank_accounts WHERE user_id = ? AND is_active = 1 ORDER BY is_primary DESC, id DESC`,
      [userId]
    ) as Promise<BankAccountRow[]>;
  }

  static async findById(id: number, userId?: number): Promise<BankAccountRow | null> {
    let sql = `SELECT * FROM bank_accounts WHERE id = ? AND is_active = 1`;
    const params: any[] = [id];
    if (userId) {
      sql += ' AND user_id = ?';
      params.push(userId);
    }
    return queryOne<RowDataPacket>(sql, params) as Promise<BankAccountRow | null>;
  }

  static async addAccount(data: {
    userId: number;
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
  }): Promise<number> {
    const masked = maskBankAccount(data.accountNumber);
    const existing = await query<RowDataPacket>(
      `SELECT id FROM bank_accounts WHERE user_id = ? AND is_active = 1`,
      [data.userId]
    );
    const isPrimary = existing.length === 0;

    const res = await execute(
      `INSERT INTO bank_accounts (
        uuid, user_id, account_holder_name, account_number, masked_account,
        ifsc_code, bank_name, is_verified, is_primary
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        randomUUID(),
        data.userId,
        data.accountHolderName,
        data.accountNumber,
        masked,
        data.ifscCode.toUpperCase(),
        data.bankName,
        isPrimary ? 1 : 0,
      ]
    );

    return res.insertId;
  }

  static async deleteAccount(id: number, userId: number): Promise<void> {
    const pendingWith = await queryOne<RowDataPacket>(
      `SELECT COUNT(*) as count FROM withdrawal_requests
       WHERE bank_account_id = ? AND status IN ('PENDING', 'UNDER_REVIEW', 'PROCESSING')`,
      [id]
    );

    if (pendingWith && Number(pendingWith.count) > 0) {
      throw new Error('Cannot remove a bank account linked to an active or pending withdrawal');
    }

    await execute(`UPDATE bank_accounts SET is_active = 0 WHERE id = ? AND user_id = ?`, [id, userId]);
  }
}
