import { query, queryOne, withTransaction } from '../config/db.js';
import { WithdrawalRequestRow } from '../types/db.types.js';
import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { randomUUID } from 'crypto';

export class WithdrawalRepository {
  static async findById(id: number): Promise<WithdrawalRequestRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT w.*, u.name as user_name, u.mobile as user_mobile,
              b.account_number, b.masked_account, b.bank_name, b.ifsc_code, b.account_holder_name,
              a.name as reviewer_name
       FROM withdrawal_requests w
       JOIN users u ON u.id = w.user_id
       JOIN bank_accounts b ON b.id = w.bank_account_id
       LEFT JOIN admin_users a ON a.id = w.reviewed_by_admin_id
       WHERE w.id = ?`,
      [id]
    ) as Promise<WithdrawalRequestRow | null>;
  }

  static async getUserWithdrawals(userId: number): Promise<WithdrawalRequestRow[]> {
    return query<RowDataPacket>(
      `SELECT w.*, b.masked_account, b.bank_name
       FROM withdrawal_requests w
       JOIN bank_accounts b ON b.id = w.bank_account_id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`,
      [userId]
    ) as Promise<WithdrawalRequestRow[]>;
  }

  static async createWithdrawalAtomic(data: {
    uuid: string;
    requestNumber: string;
    userId: number;
    bankAccountId: number;
    requestedAmount: number;
    feeAmount: number;
    payableAmount: number;
  }): Promise<number> {
    return withTransaction(async (conn: PoolConnection) => {
      const [balanceRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM user_balances WHERE user_id = ? FOR UPDATE`,
        [data.userId]
      );

      if (balanceRows.length === 0) {
        throw new Error('User balance record not found');
      }

      const balance = balanceRows[0];
      const currentAvailable = Number(balance.available_balance);

      if (currentAvailable < data.requestedAmount) {
        throw new Error(`Insufficient available balance. Available: ₹${currentAvailable.toFixed(2)}, Requested: ₹${data.requestedAmount.toFixed(2)}`);
      }

      const newAvailable = currentAvailable - data.requestedAmount;
      const newReserved = Number(balance.reserved_balance) + data.requestedAmount;

      await conn.query(
        `UPDATE user_balances
         SET available_balance = ?, reserved_balance = ?
         WHERE user_id = ?`,
        [newAvailable, newReserved, data.userId]
      );

      const [wRes] = await conn.execute<ResultSetHeader>(
        `INSERT INTO withdrawal_requests (
          uuid, request_number, user_id, bank_account_id, requested_amount, fee_amount, payable_amount, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
        [
          data.uuid,
          data.requestNumber,
          data.userId,
          data.bankAccountId,
          data.requestedAmount,
          data.feeAmount,
          data.payableAmount,
        ]
      );

      const withdrawalId = wRes.insertId;

      await conn.query(
        `INSERT INTO financial_ledger (
          uuid, transaction_number, user_id, entry_type, category, amount, balance_after, reference_id, reference_type, description
        ) VALUES (?, ?, ?, 'WITHDRAWAL_HOLD', 'RESERVED', ?, ?, ?, 'WITHDRAWAL_REQUEST', ?)`,
        [
          randomUUID(),
          `TXN-WTH-HOLD-${Date.now()}`,
          data.userId,
          -data.requestedAmount,
          newAvailable,
          withdrawalId,
          `Withdrawal hold of ₹${data.requestedAmount.toFixed(2)} for request #${data.requestNumber}`,
        ]
      );

      return withdrawalId;
    });
  }

  static async markAsPaidAtomic(
    withdrawalId: number,
    adminId: number,
    adminName: string,
    payoutReference: string
  ): Promise<void> {
    await withTransaction(async (conn: PoolConnection) => {
      const [wRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE`,
        [withdrawalId]
      );

      if (wRows.length === 0) throw new Error('Withdrawal request not found');
      const wth = wRows[0];

      if (wth.status === 'PAID') {
        throw new Error('This withdrawal request is already marked as PAID');
      }
      if (wth.status === 'REJECTED') {
        throw new Error('Cannot pay an already rejected withdrawal request');
      }

      const [bRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM user_balances WHERE user_id = ? FOR UPDATE`,
        [wth.user_id]
      );
      const balance = bRows[0];
      const newReserved = Math.max(0, Number(balance.reserved_balance) - Number(wth.requested_amount));

      await conn.query(
        `UPDATE user_balances
         SET reserved_balance = ?, total_withdrawn = total_withdrawn + ?
         WHERE user_id = ?`,
        [newReserved, wth.requested_amount, wth.user_id]
      );

      await conn.query(
        `UPDATE withdrawal_requests
         SET status = 'PAID', payout_reference = ?, reviewed_by_admin_id = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [payoutReference, adminId, withdrawalId]
      );

      await conn.query(
        `INSERT INTO financial_ledger (
          uuid, transaction_number, user_id, entry_type, category, amount, balance_after, reference_id, reference_type, description
        ) VALUES (?, ?, ?, 'WITHDRAWAL_DEBIT', 'AVAILABLE', ?, ?, ?, 'WITHDRAWAL_REQUEST', ?)`,
        [
          randomUUID(),
          `TXN-WTH-PAID-${Date.now()}`,
          wth.user_id,
          -Number(wth.requested_amount),
          Number(balance.available_balance),
          withdrawalId,
          `Bank disbursement processed for #${wth.request_number} (Ref: ${payoutReference})`,
        ]
      );

      await conn.query(
        `INSERT INTO notifications (uuid, user_id, title, message, type, link)
         VALUES (?, ?, 'Withdrawal Transferred', ?, 'SUCCESS', '/withdrawal/history')`,
        [
          randomUUID(),
          wth.user_id,
          `Your withdrawal of ₹${Number(wth.payable_amount).toFixed(2)} has been successfully transferred to your bank account. Ref: ${payoutReference}`,
        ]
      );

      await conn.query(
        `INSERT INTO admin_audit_logs (admin_id, admin_name, action, target_entity, target_id, details_json)
         VALUES (?, ?, 'PAY_WITHDRAWAL', 'WITHDRAWAL_REQUEST', ?, ?)`,
        [
          adminId,
          adminName,
          String(withdrawalId),
          JSON.stringify({ payoutReference, amount: wth.requested_amount, payable: wth.payable_amount }),
        ]
      );
    });
  }

  static async rejectWithdrawalAtomic(
    withdrawalId: number,
    adminId: number,
    adminName: string,
    reason: string
  ): Promise<void> {
    await withTransaction(async (conn: PoolConnection) => {
      const [wRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE`,
        [withdrawalId]
      );

      if (wRows.length === 0) throw new Error('Withdrawal request not found');
      const wth = wRows[0];

      if (wth.status === 'PAID') {
        throw new Error('Cannot reject an already disbursed withdrawal');
      }
      if (wth.status === 'REJECTED') {
        throw new Error('This withdrawal request is already rejected');
      }

      const [bRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM user_balances WHERE user_id = ? FOR UPDATE`,
        [wth.user_id]
      );
      const balance = bRows[0];
      const restoredAvailable = Number(balance.available_balance) + Number(wth.requested_amount);
      const restoredReserved = Math.max(0, Number(balance.reserved_balance) - Number(wth.requested_amount));

      await conn.query(
        `UPDATE user_balances
         SET available_balance = ?, reserved_balance = ?
         WHERE user_id = ?`,
        [restoredAvailable, restoredReserved, wth.user_id]
      );

      await conn.query(
        `UPDATE withdrawal_requests
         SET status = 'REJECTED', rejection_reason = ?, reviewed_by_admin_id = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [reason, adminId, withdrawalId]
      );

      await conn.query(
        `INSERT INTO financial_ledger (
          uuid, transaction_number, user_id, entry_type, category, amount, balance_after, reference_id, reference_type, description
        ) VALUES (?, ?, ?, 'WITHDRAWAL_RESTORE', 'AVAILABLE', ?, ?, ?, 'WITHDRAWAL_REQUEST', ?)`,
        [
          randomUUID(),
          `TXN-WTH-RESTORE-${Date.now()}`,
          wth.user_id,
          Number(wth.requested_amount),
          restoredAvailable,
          withdrawalId,
          `Restored funds from rejected withdrawal #${wth.request_number}. Reason: ${reason}`,
        ]
      );

      await conn.query(
        `INSERT INTO notifications (uuid, user_id, title, message, type, link)
         VALUES (?, ?, 'Withdrawal Request Rejected', ?, 'WARNING', '/withdrawal/history')`,
        [
          randomUUID(),
          wth.user_id,
          `Your withdrawal #${wth.request_number} was rejected and ₹${Number(wth.requested_amount).toFixed(2)} has been restored to your available balance. Reason: ${reason}`,
        ]
      );

      await conn.query(
        `INSERT INTO admin_audit_logs (admin_id, admin_name, action, target_entity, target_id, details_json)
         VALUES (?, ?, 'REJECT_WITHDRAWAL', 'WITHDRAWAL_REQUEST', ?, ?)`,
        [adminId, adminName, String(withdrawalId), JSON.stringify({ reason })]
      );
    });
  }

  static async getAllWithdrawalsAdmin(params: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ withdrawals: WithdrawalRequestRow[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 15;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.status) {
      where += ' AND w.status = ?';
      queryParams.push(params.status);
    }

    if (params.search) {
      where += ' AND (w.request_number LIKE ? OR u.name LIKE ? OR u.mobile LIKE ? OR b.account_number LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s, s);
    }

    const [countRes, withdrawals] = await Promise.all([
      queryOne<RowDataPacket>(
        `SELECT COUNT(*) as count
         FROM withdrawal_requests w
         JOIN users u ON u.id = w.user_id
         JOIN bank_accounts b ON b.id = w.bank_account_id
         ${where}`,
        queryParams
      ),
      query<RowDataPacket>(
        `SELECT w.*, u.name as user_name, u.mobile as user_mobile,
                b.account_number, b.masked_account, b.bank_name, b.ifsc_code, b.account_holder_name,
                a.name as reviewer_name
         FROM withdrawal_requests w
         JOIN users u ON u.id = w.user_id
         JOIN bank_accounts b ON b.id = w.bank_account_id
         LEFT JOIN admin_users a ON a.id = w.reviewed_by_admin_id
         ${where}
         ORDER BY w.created_at DESC
         LIMIT ? OFFSET ?`,
        [...queryParams, limit, offset]
      ) as Promise<WithdrawalRequestRow[]>,
    ]);

    const total = Number(countRes?.count || 0);
    return { withdrawals, total };
  }
}
