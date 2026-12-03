import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { ChatRepository } from '../repositories/chat.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class ChatController {
  static async getDirectMessages(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { friendId } = req.params;
      const messages = await ChatRepository.getDirectMessages(req.user.userId, Number(friendId));
      return sendSuccess(res, messages);
    } catch (err) {
      next(err);
    }
  }

  static async sendDirectMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { friendId } = req.params;
      const { message, messageType, message_type, mediaUrl, media_url } = req.body;
      const finalMsg = message ? message.trim() : '';
      const finalType = messageType || message_type || (mediaUrl || media_url ? 'image' : 'text');
      const finalMedia = mediaUrl || media_url || null;

      if (!finalMsg && !finalMedia) throw ApiError.badRequest('Message content or media required');

      const msg = await ChatRepository.sendDirectMessage(
        req.user.userId,
        Number(friendId),
        finalMsg,
        finalType,
        finalMedia
      );
      return sendSuccess(res, msg, 'Message sent', 201);
    } catch (err) {
      next(err);
    }
  }

  static async getBattleMessages(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { roomCode } = req.params;
      const messages = await ChatRepository.getBattleRoomMessages(roomCode);
      return sendSuccess(res, messages);
    } catch (err) {
      next(err);
    }
  }

  static async sendBattleMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { roomCode } = req.params;
      const { message, messageType, message_type, mediaUrl, media_url } = req.body;
      const finalMsg = message ? message.trim() : '';
      const finalType = messageType || message_type || (mediaUrl || media_url ? 'image' : 'text');
      const finalMedia = mediaUrl || media_url || null;

      if (!finalMsg && !finalMedia) throw ApiError.badRequest('Message content or media required');

      const msg = await ChatRepository.sendBattleRoomMessage(
        req.user.userId,
        roomCode,
        finalMsg,
        finalType,
        finalMedia
      );
      return sendSuccess(res, msg, 'Message sent', 201);
    } catch (err) {
      next(err);
    }
  }
}
