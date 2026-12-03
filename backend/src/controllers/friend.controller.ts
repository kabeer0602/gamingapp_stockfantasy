import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { FriendRepository } from '../repositories/friend.repository.js';
import { UserRepository } from '../repositories/user.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class FriendController {
  static async getFriends(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const friends = await FriendRepository.getFriends(req.user.userId);
      const pending = await FriendRepository.getPendingRequests(req.user.userId);
      return sendSuccess(res, { friends, pendingRequests: pending });
    } catch (err) {
      next(err);
    }
  }

  static async sendRequest(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { targetIdentifier } = req.body; // Can be user ID, mobile, or referral code
      if (!targetIdentifier) throw ApiError.badRequest('Friend identifier is required');

      let targetUser = null;
      if (/^\d+$/.test(String(targetIdentifier)) && Number(targetIdentifier) < 100000) {
        targetUser = await UserRepository.findById(Number(targetIdentifier));
      }
      if (!targetUser) {
        targetUser = await UserRepository.findByMobile(String(targetIdentifier));
      }
      if (!targetUser) {
        targetUser = await UserRepository.findByReferralCode(String(targetIdentifier).toUpperCase());
      }

      if (!targetUser) throw ApiError.notFound('User not found with this mobile or referral code');
      if (targetUser.id === req.user.userId) {
        throw ApiError.badRequest('You cannot send a friend request to yourself');
      }

      await FriendRepository.sendRequest(req.user.userId, targetUser.id);
      return sendSuccess(res, { targetUser: { id: targetUser.id, name: targetUser.name } }, 'Friend request sent!');
    } catch (err) {
      next(err);
    }
  }

  static async respondRequest(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { friendId } = req.params;
      const { action } = req.body; // 'ACCEPT' | 'DECLINE'

      if (action === 'ACCEPT') {
        await FriendRepository.updateStatus(req.user.userId, Number(friendId), 'ACCEPTED');
        return sendSuccess(res, null, 'Friend request accepted!');
      } else {
        await FriendRepository.removeFriend(req.user.userId, Number(friendId));
        return sendSuccess(res, null, 'Friend request declined');
      }
    } catch (err) {
      next(err);
    }
  }

  static async removeFriend(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { friendId } = req.params;
      await FriendRepository.removeFriend(req.user.userId, Number(friendId));
      return sendSuccess(res, null, 'Friend removed');
    } catch (err) {
      next(err);
    }
  }

  static async search(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const q = (req.query.q as string) || '';
      if (!q.trim()) return sendSuccess(res, []);
      const users = await FriendRepository.searchUsers(q.trim(), req.user.userId);
      return sendSuccess(res, users);
    } catch (err) {
      next(err);
    }
  }
}
