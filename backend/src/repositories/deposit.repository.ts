import { query, queryOne, execute, withTransaction } from '../config/db.js';
import { DepositRequestRow } from '../types/db.types.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { randomUUID } from 'crypto';

export class DepositRepository {
  static async findByUpiTransactionId(upiId: string): Promise<DepositRequestRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT * FROM deposit_requests WHERE upi_transaction_id = ?`,
      [upiId]
    ) as Promise<DepositRequestRow | null>;
  }

  static async findById(id: number): Promise<DepositRequestRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT d.*,
              d.screenshot_path as screenshot_url,
              d.screenshot_path as screenshotPath,
              d.request_number as deposit_reference,
              d.upi_transaction_id as utr_number,
              u.name as user_name, u.mobile as user_mobile, a.name as reviewer_name, a.name as reviewed_by_name
       FROM deposit_requests d
       JOIN users u ON u.id = d.user_id
       LEFT JOIN admin_users a ON a.id = d.reviewed_by_admin_id
       WHERE d.id = ?`,
      [id]
    ) as Promise<DepositRequestRow | null>;
  }

  static async create(data: {
    uuid: string;
    requestNumber: string;
    userId: number;
    amount: number;
    paymentMethod: string;
    upiTransactionId: string;
    screenshotPath?: string | null;
  }): Promise<number> {
    const res = await execute(
      `INSERT INTO deposit_requests (
        uuid, request_number, user_id, amount, payment_method, upi_transaction_id, screenshot_path, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'SUBMITTED')`,
      [
        data.uuid,
        data.requestNumber,
        data.userId,
        data.amount,
        data.paymentMethod,
        data.upiTransactionId,
        data.screenshotPath || null,
      ]
    );
    return res.insertId;
  }

  static async getUserDeposits(userId: number): Promise<DepositRequestRow[]> {
    return query<RowDataPacket>(
      `SELECT d.*,
              d.screenshot_path as screenshot_url,
              d.screenshot_path as screenshotPath,
              d.request_number as deposit_reference,
              d.upi_transaction_id as utr_number
       FROM deposit_requests d
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId]
    ) as Promise<DepositRequestRow[]>;
  }

  static async getAllDepositsAdmin(params: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ deposits: DepositRequestRow[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 15;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.status) {
      where += ' AND d.status = ?';
      queryParams.push(params.status);
    }

    if (params.search) {
      where += ' AND (d.request_number LIKE ? OR d.upi_transaction_id LIKE ? OR u.name LIKE ? OR u.mobile LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s, s);
    }

    const [countRes, deposits] = await Promise.all([
      queryOne<RowDataPacket>(
        `SELECT COUNT(*) as count
         FROM deposit_requests d
         JOIN users u ON u.id = d.user_id
         ${where}`,
        queryParams
      ),
      query<RowDataPacket>(
        `SELECT d.*,
                d.screenshot_path as screenshot_url,
                d.screenshot_path as screenshotPath,
                d.request_number as deposit_reference,
                d.upi_transaction_id as utr_number,
                u.name as user_name, u.mobile as user_mobile, a.name as reviewer_name, a.name as reviewed_by_name
         FROM deposit_requests d
         JOIN users u ON u.id = d.user_id
         LEFT JOIN admin_users a ON a.id = d.reviewed_by_admin_id
         ${where}
         ORDER BY d.created_at DESC
         LIMIT ? OFFSET ?`,
        [...queryParams, limit, offset]
      ) as Promise<DepositRequestRow[]>,
    ]);

    const total = Number(countRes?.count || 0);
    return { deposits, total };
  }

  static async approveDepositAtomic(depositId: number, adminId: number, adminName: string): Promise<boolean> {
    return withTransaction(async (conn) => {
      const [depRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM deposit_requests WHERE id = ? FOR UPDATE`,
        [depositId]
      );
      if (depRows.length === 0) throw new Error('Deposit request not found');

      const deposit = depRows[0];
      if (deposit.status !== 'SUBMITTED' && deposit.status !== 'UNDER_REVIEW') {
        return false;
      }

      await conn.query(
        `UPDATE deposit_requests
         SET status = 'APPROVED', reviewed_by_admin_id = ?, reviewed_at = NOW(), updated_at = NOW()
         WHERE id = ?`,
        [adminId, depositId]
      );

      const [balRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM user_balances WHERE user_id = ? FOR UPDATE`,
        [deposit.user_id]
      );
      if (balRows.length === 0) throw new Error('User balance record not found');

      const bal = balRows[0];
      const newAvail = Number(bal.available_balance) + Number(deposit.amount);
      const newTotalDep = Number(bal.total_deposited) + Number(deposit.amount);

      await conn.query(
        `UPDATE user_balances
         SET available_balance = ?, total_deposited = ?
         WHERE user_id = ?`,
        [newAvail, newTotalDep, deposit.user_id]
      );

      await conn.query(
        `INSERT INTO financial_ledger (
          uuid, transaction_number, user_id, entry_type, category, amount, balance_after,
          reference_id, reference_type, description
        ) VALUES (?, ?, ?, 'DEPOSIT_CREDIT', 'AVAILABLE', ?, ?, ?, 'DEPOSIT_REQUEST', ?)`,
        [
          randomUUID(),
          `TXN-DEP-${Date.now()}`,
          deposit.user_id,
          deposit.amount,
          newAvail,
          deposit.id,
          `Deposit approved #${deposit.request_number} (Ref: ${deposit.upi_transaction_id})`,
        ]
      );

      await conn.query(
        `INSERT INTO admin_audit_logs (
          admin_id, admin_name, action, target_entity, target_id, details_json
        ) VALUES (?, ?, 'APPROVE_DEPOSIT', 'DEPOSIT', ?, ?)`,
        [
          adminId,
          adminName,
          String(deposit.id),
          JSON.stringify({
            amount: deposit.amount,
            requestNumber: deposit.request_number,
            userId: deposit.user_id,
          }),
        ]
      );

      await conn.query(
        `INSERT INTO notifications (uuid, user_id, title, message, type, link)
         VALUES (?, ?, 'Deposit Approved', ?, 'SUCCESS', '/deposit/history')`,
        [
          randomUUID(),
          deposit.user_id,
          `Your deposit of ₹${Number(deposit.amount).toFixed(2)} (#${deposit.request_number}) has been approved and credited to your available balance.`,
        ]
      );

      return true;
    });
  }

  static async rejectDeposit(depositId: number, adminId: number, adminName: string, reason: string): Promise<void> {
    await withTransaction(async (conn) => {
      const [depRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM deposit_requests WHERE id = ? FOR UPDATE`,
        [depositId]
      );
      if (depRows.length === 0) throw new Error('Deposit request not found');

      const deposit = depRows[0];

      await conn.query(
        `UPDATE deposit_requests
         SET status = 'REJECTED', reviewed_by_admin_id = ?, rejection_reason = ?, reviewed_at = NOW(), updated_at = NOW()
         WHERE id = ?`,
        [adminId, reason, depositId]
      );

      await conn.query(
        `INSERT INTO admin_audit_logs (
          admin_id, admin_name, action, target_entity, target_id, details_json
        ) VALUES (?, ?, 'REJECT_DEPOSIT', 'DEPOSIT', ?, ?)`,
        [
          adminId,
          adminName,
          String(deposit.id),
          JSON.stringify({
            amount: deposit.amount,
            requestNumber: deposit.request_number,
            reason,
          }),
        ]
      );

      await conn.query(
        `INSERT INTO notifications (uuid, user_id, title, message, type, link)
         VALUES (?, ?, 'Deposit Rejected', ?, 'DANGER', '/deposit/history')`,
        [
          randomUUID(),
          deposit.user_id,
          `Your deposit of ₹${Number(deposit.amount).toFixed(2)} (#${deposit.request_number}) was rejected. Reason: ${reason}`,
        ]
      );
    });
  }
}
