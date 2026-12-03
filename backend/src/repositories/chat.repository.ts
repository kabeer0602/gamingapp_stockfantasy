import { query, queryOne, execute } from '../config/db.js';
import { randomUUID } from 'crypto';
import { RowDataPacket } from 'mysql2';

export class ChatRepository {
  static async getDirectMessages(userId: number, friendId: number, limit = 50) {
    const roomId = [userId, friendId].sort((a, b) => a - b).join('_');
    return query<RowDataPacket>(
      `SELECT m.*, u.name as sender_name, u.avatar_url as sender_avatar
       FROM chat_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_type = 'DIRECT' AND m.room_id = ?
       ORDER BY m.created_at ASC
       LIMIT ?`,
      [roomId, limit]
    );
  }

  static async sendDirectMessage(
    senderId: number,
    recipientId: number,
    message: string,
    messageType: string = 'text',
    mediaUrl: string | null = null
  ) {
    const roomId = [senderId, recipientId].sort((a, b) => a - b).join('_');
    const uuid = randomUUID();
    const res = await execute(
      `INSERT INTO chat_messages (
        uuid, conversation_type, room_id, sender_id, recipient_id, message, message_type, media_url
      ) VALUES (?, 'DIRECT', ?, ?, ?, ?, ?, ?)`,
      [uuid, roomId, senderId, recipientId, message, messageType, mediaUrl]
    );
    return {
      id: res.insertId,
      uuid,
      senderId,
      recipientId,
      sender_id: senderId,
      recipient_id: recipientId,
      message,
      message_type: messageType,
      media_url: mediaUrl,
      roomId,
      room_id: roomId,
      created_at: new Date(),
      createdAt: new Date(),
    };
  }

  static async getBattleRoomMessages(roomCode: string, limit = 50) {
    return query<RowDataPacket>(
      `SELECT m.*, u.name as sender_name, u.avatar_url as sender_avatar
       FROM chat_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_type = 'BATTLE_ROOM' AND m.room_id = ?
       ORDER BY m.created_at ASC
       LIMIT ?`,
      [roomCode, limit]
    );
  }

  static async sendBattleRoomMessage(
    senderId: number,
    roomCode: string,
    message: string,
    messageType: string = 'text',
    mediaUrl: string | null = null
  ) {
    const uuid = randomUUID();
    const res = await execute(
      `INSERT INTO chat_messages (
        uuid, conversation_type, room_id, sender_id, message, message_type, media_url
      ) VALUES (?, 'BATTLE_ROOM', ?, ?, ?, ?, ?)`,
      [uuid, roomCode, senderId, message, messageType, mediaUrl]
    );
    return {
      id: res.insertId,
      uuid,
      senderId,
      sender_id: senderId,
      roomCode,
      room_id: roomCode,
      message,
      message_type: messageType,
      media_url: mediaUrl,
      created_at: new Date(),
      createdAt: new Date(),
    };
  }
}
