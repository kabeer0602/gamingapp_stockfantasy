import { query, queryOne, execute, withTransaction } from '../config/db.js';
import { RowDataPacket } from 'mysql2';
import { randomUUID } from 'crypto';

export class SupportRepository {
  static async getUserTickets(userId: number): Promise<any[]> {
    return query<RowDataPacket>(
      `SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC`,
      [userId]
    );
  }

  static async getTicketById(id: number, userId?: number): Promise<any | null> {
    let sql = `SELECT t.*, u.name as user_name, u.mobile as user_mobile
               FROM support_tickets t
               JOIN users u ON u.id = t.user_id
               WHERE t.id = ?`;
    const params: any[] = [id];

    if (userId) {
      sql += ' AND t.user_id = ?';
      params.push(userId);
    }

    const ticket = await queryOne<RowDataPacket>(sql, params);
    if (!ticket) return null;

    const replies = await query<RowDataPacket>(
      `SELECT * FROM ticket_replies WHERE ticket_id = ? ORDER BY created_at ASC`,
      [id]
    );

    return { ...ticket, replies };
  }

  static async createTicket(data: {
    userId: number;
    category: string;
    subject: string;
    description: string;
    attachmentUrl?: string;
  }): Promise<number> {
    const ticketNum = `TCK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const res = await execute(
      `INSERT INTO support_tickets (
        uuid, ticket_number, user_id, category, subject, description, attachment_url, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN')`,
      [
        randomUUID(),
        ticketNum,
        data.userId,
        data.category,
        data.subject,
        data.description,
        data.attachmentUrl || null,
      ]
    );
    return res.insertId;
  }

  static async addReply(data: {
    ticketId: number;
    senderType: 'USER' | 'ADMIN';
    senderId: number;
    senderName: string;
    message: string;
    updateStatusTo?: string;
  }): Promise<void> {
    await withTransaction(async (conn) => {
      await conn.query(
        `INSERT INTO ticket_replies (ticket_id, sender_type, sender_id, sender_name, message)
         VALUES (?, ?, ?, ?, ?)`,
        [data.ticketId, data.senderType, data.senderId, data.senderName, data.message]
      );

      const status = data.updateStatusTo || (data.senderType === 'ADMIN' ? 'AWAITING_USER' : 'IN_PROGRESS');
      await conn.query(
        `UPDATE support_tickets SET status = ?, updated_at = NOW() WHERE id = ?`,
        [status, data.ticketId]
      );
    });
  }

  static async getAllTicketsAdmin(params: {
    status?: string;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ tickets: any[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 15;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.status) {
      where += ' AND t.status = ?';
      queryParams.push(params.status);
    }

    if (params.category) {
      where += ' AND t.category = ?';
      queryParams.push(params.category);
    }

    if (params.search) {
      where += ' AND (t.ticket_number LIKE ? OR t.subject LIKE ? OR u.name LIKE ? OR u.mobile LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s, s);
    }

    const countRes = await queryOne<RowDataPacket>(
      `SELECT COUNT(*) as count
       FROM support_tickets t
       JOIN users u ON u.id = t.user_id
       ${where}`,
      queryParams
    );

    const total = Number(countRes?.count || 0);

    const tickets = await query<RowDataPacket>(
      `SELECT t.*, u.name as user_name, u.mobile as user_mobile
       FROM support_tickets t
       JOIN users u ON u.id = t.user_id
       ${where}
       ORDER BY t.updated_at DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { tickets, total };
  }
}
