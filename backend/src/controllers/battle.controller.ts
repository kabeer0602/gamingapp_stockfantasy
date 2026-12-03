import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { BattleService } from '../services/battle.service.js';
import { BattleRepository } from '../repositories/battle.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class BattleController {
  static async listBattles(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const mode = req.query.mode as string | undefined;
      const status = req.query.status as string | undefined;
      const mine = req.query.mine === 'true';

      const battles = await BattleRepository.listBattles({
        mode,
        status,
        userId: mine && req.user ? req.user.userId : undefined,
        currentUserId: req.user ? req.user.userId : undefined,
        limit: 50,
      });

      return sendSuccess(res, battles);
    } catch (err) {
      next(err);
    }
  }

  static async getBattle(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { idOrCode } = req.params;
      const data = await BattleService.getLiveBattleState(idOrCode);
      return sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async createBattle(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { title, mode, entryFee, marketType, durationMinutes } = req.body;

      const result = await BattleService.createBattle({
        userId: req.user.userId,
        title,
        mode: mode || '1v1',
        entryFee: Number(entryFee),
        marketType: marketType || 'ALL',
        durationMinutes: durationMinutes ? Number(durationMinutes) : 5,
      });

      return sendSuccess(res, result, 'Battle created successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async joinBattle(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { idOrCode } = req.params;
      const { teamPreference } = req.body;

      const result = await BattleService.joinBattle({
        battleIdOrCode: idOrCode,
        userId: req.user.userId,
        teamPreference,
      });

      return sendSuccess(res, result, 'Joined battle successfully');
    } catch (err) {
      next(err);
    }
  }

  static async submitPortfolio(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { idOrCode } = req.params;
      const { picks } = req.body;

      const battle =
        /^\d+$/.test(idOrCode)
          ? await BattleRepository.findById(Number(idOrCode))
          : await BattleRepository.findByRoomCode(idOrCode);

      if (!battle) throw ApiError.notFound('Battle not found');

      const result = await BattleService.submitPortfolio({
        battleId: battle.id,
        userId: req.user.userId,
        picks,
      });

      return sendSuccess(res, result, 'Portfolio locked successfully');
    } catch (err) {
      next(err);
    }
  }

  static async claimForfeit(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { idOrCode } = req.params;

      const result = await BattleService.claimForfeit(idOrCode, req.user.userId);
      return sendSuccess(res, result, result.message);
    } catch (err) {
      next(err);
    }
  }
}

