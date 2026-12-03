import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { CricketTournamentService } from '../services/cricket/cricket-tournament.service.js';
import { CricketAuctionService } from '../services/cricket/cricket-auction.service.js';
import { CricketStrategyService } from '../services/cricket/cricket-strategy.service.js';
import { CricketSimulationService } from '../services/cricket/cricket-simulation.service.js';
import { CricketRepository } from '../repositories/cricket.repository.js';
import { cricbuzzAdapter } from '../services/cricket/providers/cricbuzz-adapter.service.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class CricketController {
  // Tournaments
  static async listTournaments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as string | undefined;
      const currentUserId = req.user?.userId;
      const tournaments = await CricketTournamentService.listTournaments({
        status,
        currentUserId,
      });
      return sendSuccess(res, tournaments);
    } catch (err) {
      next(err);
    }
  }

  static async getTournament(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { idOrCode } = req.params;
      const currentUserId = req.user?.userId;
      const data = await CricketTournamentService.getTournamentDetails(idOrCode, currentUserId);
      return sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async createTournament(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { title, format, maxParticipants, virtualPurseCredits, bidTimerSeconds, entryFeeInr, teamName, rules } = req.body;

      const result = await CricketTournamentService.createTournament({
        userId: req.user.userId,
        title,
        format,
        maxParticipants,
        virtualPurseCredits,
        bidTimerSeconds,
        entryFeeInr,
        teamName,
        rules,
      });

      return sendSuccess(res, result, 'Cricket tournament room created successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async joinTournament(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { idOrCode } = req.params;
      const { teamName } = req.body;

      const result = await CricketTournamentService.joinTournament({
        roomCode: idOrCode,
        userId: req.user.userId,
        teamName,
      });

      return sendSuccess(res, result, 'Joined cricket tournament room successfully');
    } catch (err) {
      next(err);
    }
  }

  static async setReady(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { idOrCode } = req.params;
      const { isReady = true } = req.body;

      const result = await CricketTournamentService.setReady(idOrCode, req.user.userId, isReady);
      return sendSuccess(res, result, 'Readiness updated');
    } catch (err) {
      next(err);
    }
  }

  static async startAuction(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { idOrCode } = req.params;
      const tournament = await CricketRepository.findTournamentByIdOrCode(idOrCode);
      if (!tournament) throw ApiError.notFound('Tournament not found');

      if (tournament.created_by_user_id !== req.user.userId) {
        throw ApiError.forbidden('Only tournament host can manually trigger the auction start.');
      }

      await CricketTournamentService.startAuction(tournament.id);
      return sendSuccess(res, { success: true }, 'Auction initiated successfully');
    } catch (err) {
      next(err);
    }
  }

  // Players & Form
  static async listPlayers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const role = req.query.role as string | undefined;
      const country = req.query.country as string | undefined;
      const search = req.query.search as string | undefined;

      const players = await CricketRepository.getPlayers({ role, country, search });
      return sendSuccess(res, players);
    } catch (err) {
      next(err);
    }
  }

  static async getPlayer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const playerId = Number(req.params.id);
      const player = await CricketRepository.getPlayerById(playerId);
      if (!player) throw ApiError.notFound('Player not found');
      return sendSuccess(res, player);
    } catch (err) {
      next(err);
    }
  }

  // Auction Bidding
  static async placeBid(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { idOrCode } = req.params;
      const { lotId, bidAmount } = req.body;

      const tournament = await CricketRepository.findTournamentByIdOrCode(idOrCode);
      if (!tournament) throw ApiError.notFound('Tournament not found');

      const result = await CricketAuctionService.placeBid({
        tournamentId: tournament.id,
        lotId: Number(lotId),
        userId: req.user.userId,
        bidAmount: Number(bidAmount),
      });

      return sendSuccess(res, result, 'Bid successfully placed');
    } catch (err) {
      next(err);
    }
  }

  static async getActiveLot(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { idOrCode } = req.params;
      const tournament = await CricketRepository.findTournamentByIdOrCode(idOrCode);
      if (!tournament) throw ApiError.notFound('Tournament not found');

      const details = await CricketTournamentService.getTournamentDetails(tournament.id, req.user?.userId);
      return sendSuccess(res, details.activeLot);
    } catch (err) {
      next(err);
    }
  }

  // Squad & Strategy
  static async getSquad(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { idOrCode, participantId } = req.params;
      const tournament = await CricketRepository.findTournamentByIdOrCode(idOrCode);
      if (!tournament) throw ApiError.notFound('Tournament not found');

      let targetParticipantId = Number(participantId);
      if (!targetParticipantId && req.user) {
        const participant = await CricketRepository.getParticipant(tournament.id, req.user.userId);
        if (participant) targetParticipantId = participant.id;
      }
      if (!targetParticipantId) {
        const parts = await CricketRepository.getParticipants(tournament.id);
        if (parts.length > 0) targetParticipantId = parts[0].id;
      }

      if (!targetParticipantId) {
        return sendSuccess(res, []);
      }

      const squad = await CricketRepository.getSquad(tournament.id, targetParticipantId);
      const lineup = await CricketRepository.getLineup(tournament.id, targetParticipantId);
      const bowlingPlan = await CricketRepository.getBowlingPlan(tournament.id, targetParticipantId);

      return sendSuccess(res, squad, 'Squad fetched');
    } catch (err) {
      next(err);
    }
  }

  static async submitStrategy(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { idOrCode } = req.params;
      const { playingXI, bowlingPlan } = req.body;

      const tournament = await CricketRepository.findTournamentByIdOrCode(idOrCode);
      if (!tournament) throw ApiError.notFound('Tournament not found');

      const result = await CricketStrategyService.submitStrategy({
        tournamentId: tournament.id,
        userId: req.user.userId,
        strategy: { playingXI, bowlingPlan },
      });

      return sendSuccess(res, result, 'Strategy locked successfully');
    } catch (err) {
      next(err);
    }
  }

  // Matches & Simulator
  static async getMatch(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const matchId = Number(req.params.matchId);
      const data = await CricketSimulationService.getMatchState(matchId);
      return sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async simulateMatch(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const matchId = Number(req.params.matchId);
      const result = await CricketSimulationService.simulateMatch(matchId);
      return sendSuccess(res, result, 'Match simulated successfully');
    } catch (err) {
      next(err);
    }
  }

  // Standings
  static async getStandings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { idOrCode } = req.params;
      const tournament = await CricketRepository.findTournamentByIdOrCode(idOrCode);
      if (!tournament) throw ApiError.notFound('Tournament not found');

      const standings = await CricketRepository.getTournamentStandings(tournament.id);
      return sendSuccess(res, standings);
    } catch (err) {
      next(err);
    }
  }
}
