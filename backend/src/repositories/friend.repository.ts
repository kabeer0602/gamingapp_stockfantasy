import { query, queryOne, execute } from '../config/db.js';
import { RowDataPacket } from 'mysql2';

export class FriendRepository {
  static async getFriends(userId: number) {
    return query<RowDataPacket>(
      `SELECT f.id as friendship_id, f.status, f.created_at,
              u.id as friend_id, u.name as friend_name, u.avatar_url as friend_avatar,
              u.mobile as friend_mobile, u.referral_code as friend_code
       FROM friendships f
       JOIN users u ON (u.id = IF(f.user_id = ?, f.friend_id, f.user_id))
       WHERE (f.user_id = ? OR f.friend_id = ?) AND f.status = 'ACCEPTED'
       ORDER BY f.updated_at DESC`,
      [userId, userId, userId]
    );
  }

  static async getPendingRequests(userId: number) {
    return query<RowDataPacket>(
      `SELECT f.id as friendship_id, f.status, f.created_at, f.user_id as sender_id,
              u.id as user_id, u.name as user_name, u.avatar_url as user_avatar, u.mobile as user_mobile
       FROM friendships f
       JOIN users u ON u.id = f.user_id
       WHERE f.friend_id = ? AND f.status = 'PENDING'
       ORDER BY f.created_at DESC`,
      [userId]
    );
  }

  static async sendRequest(userId: number, friendId: number): Promise<void> {
    await execute(
      `INSERT INTO friendships (user_id, friend_id, status)
       VALUES (?, ?, 'PENDING')
       ON DUPLICATE KEY UPDATE status = 'PENDING'`,
      [userId, friendId]
    );
  }

  static async updateStatus(userId: number, friendId: number, status: 'ACCEPTED' | 'DECLINED' | 'BLOCKED'): Promise<void> {
    await execute(
      `UPDATE friendships
       SET status = ?
       WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      [status, userId, friendId, friendId, userId]
    );
  }

  static async removeFriend(userId: number, friendId: number): Promise<void> {
    await execute(
      `DELETE FROM friendships
       WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      [userId, friendId, friendId, userId]
    );
  }

  static async searchUsers(search: string, currentUserId: number) {
    const s = `%${search}%`;
    return query<RowDataPacket>(
      `SELECT id, name, avatar_url, mobile, referral_code
       FROM users
       WHERE id != ? AND (name LIKE ? OR mobile LIKE ? OR referral_code LIKE ?)
       LIMIT 10`,
      [currentUserId, s, s, s]
    );
  }
}
