import { Response, NextFunction } from 'express';
import { AuthenticatedAdminRequest } from '../middleware/admin-auth.middleware.js';
import { CricketRepository } from '../repositories/cricket.repository.js';
import { cricbuzzAdapter } from '../services/cricket/providers/cricbuzz-adapter.service.js';
import { query, queryOne, execute } from '../config/db.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { randomUUID } from 'crypto';
import { RowDataPacket } from 'mysql2';

export class CricketAdminController {
  // 1. List all cricket tournaments with audit details
  static async adminListTournaments(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
    try {
      const tournaments = await CricketRepository.listTournaments({ limit: 100 });
      return sendSuccess(res, tournaments);
    } catch (err) {
      next(err);
    }
  }

  // 2. Moderate / Pause / Cancel tournament
  static async adminUpdateTournamentStatus(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
    try {
      const tournamentId = Number(req.params.id);
      const { status, reason } = req.body;

      if (!['WAITING', 'AUCTION', 'SQUAD_SELECTION', 'STRATEGY_LOCKED', 'LIVE_MATCH', 'COMPLETED', 'CANCELLED'].includes(status)) {
        throw ApiError.badRequest('Invalid tournament status');
      }

      const tournament = await CricketRepository.findTournamentById(tournamentId);
      if (!tournament) throw ApiError.notFound('Tournament not found');

      await execute('UPDATE cricket_tournaments SET status = ? WHERE id = ?', [status, tournamentId]);

      await CricketRepository.logAudit({
        tournamentId,
        action: `ADMIN_STATUS_CHANGE_${status}`,
        userId: req.admin?.adminId,
        role: req.admin?.role || 'SUPER_ADMIN',
        reason: reason || 'Admin moderation update',
        details: { previousStatus: tournament.status, newStatus: status },
      });

      return sendSuccess(res, { success: true, status }, 'Tournament status updated by administrator');
    } catch (err) {
      next(err);
    }
  }

  // 3. Player Catalogue Management
  static async adminListPlayers(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
    try {
      const players = await CricketRepository.getPlayers();
      return sendSuccess(res, players);
    } catch (err) {
      next(err);
    }
  }

  static async adminCreatePlayer(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
    try {
      const { name, shortName, country, role, battingStyle, bowlingStyle, basePriceCredits, battingSkill, bowlingSkill, fieldingSkill } = req.body;

      if (!name || !shortName || !country || !role) {
        throw ApiError.badRequest('Missing required player information');
      }

      const resInsert = await execute(
        `INSERT INTO cricket_players (
          uuid, name, short_name, country, role, batting_style, bowling_style,
          base_price_credits, batting_skill, bowling_skill, fielding_skill
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          name,
          shortName,
          country,
          role,
          battingStyle || 'Right Handed Bat',
          bowlingStyle || 'None',
          basePriceCredits || 50,
          battingSkill || 75,
          bowlingSkill || 50,
          fieldingSkill || 75,
        ]
      );

      const playerId = (resInsert as any).insertId;

      // Create initial baseline snapshot
      await execute(
        `INSERT INTO cricket_player_form_snapshots (
          player_id, matches_last_5, runs_last_5, balls_last_5, batting_average,
          batting_strike_rate, wickets_last_5, overs_last_5, bowling_economy,
          recent_form_rating, data_source
        ) VALUES (?, 5, 120, 85, 30.00, 141.18, 4, 12.0, 7.80, 7.50, 'CRICBUZZ_ADAPTER')`,
        [playerId]
      );

      await CricketRepository.logAudit({
        action: 'ADMIN_CREATE_PLAYER',
        userId: req.admin?.adminId,
        role: req.admin?.role,
        details: { playerId, name, role },
      });

      return sendSuccess(res, { playerId, name }, 'Cricketer added to catalogue successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  // 4. Trigger Cricbuzz Form Data Refresh
  static async adminRefreshPlayerForm(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
    try {
      const playerId = Number(req.params.id);
      const refreshed = await cricbuzzAdapter.refreshPlayerForm(playerId);
      if (!refreshed) throw ApiError.notFound('Player not found');

      return sendSuccess(res, refreshed, 'Player form refreshed from Cricbuzz adapter');
    } catch (err) {
      next(err);
    }
  }

  // 5. Game Settings & Feature Flags (e.g. ₹50 entry contribution compliance flag)
  static async adminGetSettings(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
    try {
      const settings = await query<RowDataPacket>(
        "SELECT * FROM application_settings WHERE setting_key LIKE 'cricket_%'"
      );
      return sendSuccess(res, settings);
    } catch (err) {
      next(err);
    }
  }

  static async adminUpdateSettings(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
    try {
      const { settingKey, settingValue, reason } = req.body;
      if (!settingKey) throw ApiError.badRequest('settingKey is required');

      // Security check: If toggling paid contributions on, require documented legal reason
      if (settingKey === 'cricket_paid_contributions_enabled' && settingValue === 'true') {
        if (!reason || reason.trim().length < 10) {
          throw ApiError.badRequest(
            'Documented legal approval reference and justification required before enabling paid entry contributions.'
          );
        }
      }

      await execute(
        'UPDATE application_settings SET setting_value = ? WHERE setting_key = ?',
        [String(settingValue), settingKey]
      );

      await CricketRepository.logAudit({
        action: 'ADMIN_UPDATE_SETTING',
        userId: req.admin?.adminId,
        role: req.admin?.role,
        reason: reason || null,
        details: { settingKey, settingValue },
      });

      return sendSuccess(res, { settingKey, settingValue }, 'Setting updated successfully');
    } catch (err) {
      next(err);
    }
  }

  // 6. Audit Trail Logs for Cricket Game
  static async adminGetAuditLogs(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
    try {
      const logs = await query<RowDataPacket>(
        'SELECT * FROM cricket_game_audit_logs ORDER BY id DESC LIMIT 100'
      );
      return sendSuccess(res, logs);
    } catch (err) {
      next(err);
    }
  }
}
