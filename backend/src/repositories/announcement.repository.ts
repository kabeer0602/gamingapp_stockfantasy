import { query, queryOne, execute } from '../config/db.js';
import { RowDataPacket } from 'mysql2';
import { randomUUID } from 'crypto';

export interface AnnouncementRow {
  id: number;
  uuid: string;
  title: string;
  message: string;
  type: string;
  image_url: string | null;
  action_label: string | null;
  action_url: string | null;
  show_popup: boolean;
  is_active: boolean;
  target_audience: string;
  created_by_admin_id: number | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export class AnnouncementRepository {
  static async getAll(params?: {
    search?: string;
    type?: string;
    isActive?: boolean;
  }): Promise<AnnouncementRow[]> {
    let sql = 'SELECT * FROM announcements WHERE 1=1';
    const values: any[] = [];

    if (params?.search) {
      sql += ' AND (title LIKE ? OR message LIKE ?)';
      values.push(`%${params.search}%`, `%${params.search}%`);
    }
    if (params?.type) {
      sql += ' AND type = ?';
      values.push(params.type);
    }
    if (params?.isActive !== undefined) {
      sql += ' AND is_active = ?';
      values.push(params.isActive ? 1 : 0);
    }

    sql += ' ORDER BY created_at DESC';
    return query<RowDataPacket>(sql, values) as Promise<AnnouncementRow[]>;
  }

  static async findById(id: number): Promise<AnnouncementRow | null> {
    return queryOne<RowDataPacket>('SELECT * FROM announcements WHERE id = ?', [id]) as Promise<AnnouncementRow | null>;
  }

  static async getActivePopups(): Promise<AnnouncementRow[]> {
    return query<RowDataPacket>(
      'SELECT * FROM announcements WHERE is_active = 1 AND show_popup = 1 ORDER BY created_at DESC LIMIT 5'
    ) as Promise<AnnouncementRow[]>;
  }

  static async getActive(): Promise<AnnouncementRow[]> {
    return query<RowDataPacket>(
      'SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC LIMIT 20'
    ) as Promise<AnnouncementRow[]>;
  }

  static async create(data: {
    title: string;
    message: string;
    type?: string;
    imageUrl?: string | null;
    actionLabel?: string | null;
    actionUrl?: string | null;
    showPopup?: boolean;
    isActive?: boolean;
    targetAudience?: string;
    adminId?: number;
    broadcastToNotifications?: boolean;
  }): Promise<number> {
    const uuid = randomUUID();
    const type = data.type || 'INFO';
    const imageUrl = data.imageUrl || null;
    const actionLabel = data.actionLabel || null;
    const actionUrl = data.actionUrl || null;
    const showPopup = data.showPopup ?? true;
    const isActive = data.isActive ?? true;
    const targetAudience = data.targetAudience || 'ALL';
    const adminId = data.adminId || null;

    const res = await execute(
      `INSERT INTO announcements (
        uuid, title, message, type, image_url, action_label, action_url,
        show_popup, is_active, target_audience, created_by_admin_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuid,
        data.title,
        data.message,
        type,
        imageUrl,
        actionLabel,
        actionUrl,
        showPopup ? 1 : 0,
        isActive ? 1 : 0,
        targetAudience,
        adminId,
      ]
    );

    const announcementId = res.insertId;

    // Broadcast to user notifications table so bell icon lights up for all users
    if (data.broadcastToNotifications !== false) {
      try {
        await execute(
          `INSERT INTO notifications (uuid, user_id, title, message, type, link, image_url, is_read)
           SELECT UUID(), id, ?, ?, ?, ?, ?, 0
           FROM users
           WHERE account_status != 'SUSPENDED'`,
          [data.title, data.message, type, actionUrl, imageUrl]
        );
      } catch (notifErr) {
        console.error('Failed to fan out broadcast notifications:', notifErr);
      }
    }

    return announcementId;
  }

  static async toggleStatus(id: number, isActive: boolean): Promise<void> {
    await execute('UPDATE announcements SET is_active = ?, updated_at = NOW() WHERE id = ?', [
      isActive ? 1 : 0,
      id,
    ]);
  }

  static async delete(id: number): Promise<void> {
    await execute('DELETE FROM announcements WHERE id = ?', [id]);
  }
}
