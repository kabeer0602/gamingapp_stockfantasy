import { Response, NextFunction } from 'express';
import { GameService } from '../services/game.service.js';
import { GameRepository } from '../repositories/game.repository.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class GameController {
  /**
   * GET /api/rewards (or /api/games)
   * Fetch current user's gaming dashboard, active plan multiplier, and status of the 4 games
   */
  static async getDashboard(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const data = await GameService.getGameHub(req.user.userId);
      return sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/rewards/play
   * Complete a game, claim the daily reward, and credit to user's wallet
   */
  static async playGame(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { gameId, metadata } = req.body;
      if (!gameId) throw ApiError.badRequest('Game ID is required');

      const result = await GameService.playGame(req.user.userId, gameId, metadata);
      return sendSuccess(res, result, result.message, 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/rewards/candy-crush
   * Fetch current user's Candy Crush Saga progression, stats, and current level target
   */
  static async getCandyCrush(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const data = await GameService.getCandyCrushDetails(req.user.userId);
      return sendSuccess(res, data, 'Candy Crush status fetched', 200);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/rewards/candy-crush/complete
   * Submit completed level score, moves, stars, and receive immediate progressive cash reward
   */
  static async submitCandyCrushLevel(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { level, score, stars, movesRemaining } = req.body;
      const result = await GameService.submitCandyCrushVictory(req.user.userId, {
        level: Number(level),
        score: Number(score),
        stars: Number(stars),
        movesRemaining: Number(movesRemaining || 0),
      });
      return sendSuccess(res, result, result.message, 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/rewards/convert
   * Convert user points to cash (100 Points = 1 INR) and credit main available balance
   */
  static async convertPoints(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const points = parseInt(req.body.points, 10);
      if (isNaN(points) || points < 100) {
        throw ApiError.badRequest('Minimum 100 points required to convert into wallet cash (100 Points = ₹1.00).');
      }

      const result = await GameService.convertPointsToCash(req.user.userId, points);
      return sendSuccess(res, result, result.message, 200);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/admin/games/logs
   * Admin view of all game completion audit logs
   */
  static async adminGetLogs(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const search = req.query.search as string;
      const gameId = req.query.gameId as string;

      const data = await GameRepository.getAllGameLogsAdmin({ page, limit, search, gameId });
      return sendSuccess(res, data.logs, 'Game logs fetched', 200, {
        page,
        limit,
        total: data.total,
        totalPages: Math.ceil(data.total / limit),
      });
    } catch (err) {
      next(err);
    }
  }
}
