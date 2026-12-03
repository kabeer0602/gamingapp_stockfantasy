import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { query, queryOne, execute, withTransaction } from '../config/db.js';
import {
  CricketTournamentRow,
  CricketParticipantRow,
  CricketPlayerRow,
  CricketPlayerFormSnapshotRow,
  CricketAuctionLotRow,
  CricketAuctionBidRow,
  CricketSquadRow,
  CricketLineupRow,
  CricketBowlingPlanRow,
  CricketMatchRow,
  CricketMatchInningsRow,
  CricketMatchDeliveryRow,
  CricketMatchPlayerStatRow,
  CricketTournamentStandingRow,
  CricketGameAuditLogRow,
  CricketTournamentStatus,
  CricketAuctionLotStatus,
  CricketMatchStatus,
} from '../types/db.types.js';

export class CricketRepository {
  // ==========================================
  // TOURNAMENT QUERIES
  // ==========================================

  static async listTournaments(params: {
    status?: string;
    currentUserId?: number;
    limit?: number;
  }): Promise<CricketTournamentRow[]> {
    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.status) {
      where += ' AND t.status = ?';
      queryParams.push(params.status);
    }

    const currentUserId = params.currentUserId || 0;
    const limit = params.limit || 50;

    return query<RowDataPacket>(
      `SELECT t.*, u.name as creator_name,
              (SELECT COUNT(*) FROM cricket_participants p WHERE p.tournament_id = t.id) as participant_count,
              EXISTS (SELECT 1 FROM cricket_participants cp WHERE cp.tournament_id = t.id AND cp.user_id = ?) as is_participant
       FROM cricket_tournaments t
       JOIN users u ON u.id = t.created_by_user_id
       ${where}
       ORDER BY 
         (CASE WHEN t.status = 'AUCTION' THEN 1 
               WHEN t.status = 'LIVE_MATCH' THEN 2 
               WHEN t.status = 'WAITING' THEN 3 
               WHEN t.status = 'SQUAD_SELECTION' THEN 4 
               ELSE 5 END),
         t.created_at DESC
       LIMIT ?`,
      [currentUserId, ...queryParams, limit]
    ) as Promise<CricketTournamentRow[]>;
  }

  static async findTournamentById(id: number, currentUserId?: number): Promise<CricketTournamentRow | null> {
    const userId = currentUserId || 0;
    return queryOne<RowDataPacket>(
      `SELECT t.*, u.name as creator_name,
              (SELECT COUNT(*) FROM cricket_participants p WHERE p.tournament_id = t.id) as participant_count,
              EXISTS (SELECT 1 FROM cricket_participants cp WHERE cp.tournament_id = t.id AND cp.user_id = ?) as is_participant
       FROM cricket_tournaments t
       JOIN users u ON u.id = t.created_by_user_id
       WHERE t.id = ?`,
      [userId, id]
    ) as Promise<CricketTournamentRow | null>;
  }

  static async findTournamentByIdOrCode(idOrCode: string | number, currentUserId?: number): Promise<CricketTournamentRow | null> {
    const num = Number(idOrCode);
    if (!isNaN(num) && num > 0) {
      const byId = await this.findTournamentById(num, currentUserId);
      if (byId) return byId;
    }
    return this.findTournamentByCode(String(idOrCode), currentUserId);
  }

  static async findTournamentByCode(code: string, currentUserId?: number): Promise<CricketTournamentRow | null> {
    const userId = currentUserId || 0;
    return queryOne<RowDataPacket>(
      `SELECT t.*, u.name as creator_name,
              (SELECT COUNT(*) FROM cricket_participants p WHERE p.tournament_id = t.id) as participant_count,
              EXISTS (SELECT 1 FROM cricket_participants cp WHERE cp.tournament_id = t.id AND cp.user_id = ?) as is_participant
       FROM cricket_tournaments t
       JOIN users u ON u.id = t.created_by_user_id
       WHERE t.room_code = ?`,
      [userId, code]
    ) as Promise<CricketTournamentRow | null>;
  }

  static async updateTournamentStatus(
    tournamentId: number,
    status: CricketTournamentStatus,
    currentLotId?: number | null,
    winnerParticipantId?: number | null
  ): Promise<void> {
    const updates: string[] = ['status = ?'];
    const params: any[] = [status];

    if (currentLotId !== undefined) {
      updates.push('current_lot_id = ?');
      params.push(currentLotId);
    }
    if (winnerParticipantId !== undefined) {
      updates.push('winner_participant_id = ?');
      params.push(winnerParticipantId);
    }

    params.push(tournamentId);
    await execute(`UPDATE cricket_tournaments SET ${updates.join(', ')} WHERE id = ?`, params);
  }

  // ==========================================
  // PARTICIPANT QUERIES
  // ==========================================

  static async getParticipants(tournamentId: number): Promise<CricketParticipantRow[]> {
    return query<RowDataPacket>(
      `SELECT p.*, u.name as user_name, u.avatar_url as user_avatar
       FROM cricket_participants p
       JOIN users u ON u.id = p.user_id
       WHERE p.tournament_id = ?
       ORDER BY p.id ASC`,
      [tournamentId]
    ) as Promise<CricketParticipantRow[]>;
  }

  static async getParticipant(tournamentId: number, userId: number): Promise<CricketParticipantRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT p.*, u.name as user_name, u.avatar_url as user_avatar
       FROM cricket_participants p
       JOIN users u ON u.id = p.user_id
       WHERE p.tournament_id = ? AND p.user_id = ?`,
      [tournamentId, userId]
    ) as Promise<CricketParticipantRow | null>;
  }

  static async addParticipant(
    tournamentId: number,
    userId: number,
    teamName: string,
    initialPurse: number
  ): Promise<number> {
    const res = await execute(
      `INSERT INTO cricket_participants (tournament_id, user_id, team_name, purse_remaining, is_ready)
       VALUES (?, ?, ?, ?, FALSE)`,
      [tournamentId, userId, teamName, initialPurse]
    );
    return res.insertId;
  }

  static async setParticipantReady(tournamentId: number, userId: number, isReady: boolean): Promise<void> {
    await execute(
      `UPDATE cricket_participants SET is_ready = ? WHERE tournament_id = ? AND user_id = ?`,
      [isReady, tournamentId, userId]
    );
  }

  static async setStrategySubmitted(participantId: number, submitted: boolean): Promise<void> {
    await execute(
      `UPDATE cricket_participants SET strategy_submitted = ? WHERE id = ?`,
      [submitted, participantId]
    );
  }

  // ==========================================
  // PLAYERS & CATALOGUE
  // ==========================================

  static async getPlayers(filter?: { role?: string; country?: string; search?: string }): Promise<CricketPlayerRow[]> {
    let sql = `SELECT p.*,
                      f.runs_last_5, f.balls_last_5, f.batting_average, f.batting_strike_rate,
                      f.wickets_last_5, f.overs_last_5, f.bowling_economy, f.recent_form_rating,
                      f.verified_playing_status, f.data_source, f.last_updated_at
               FROM cricket_players p
               LEFT JOIN cricket_player_form_snapshots f ON f.player_id = p.id
               WHERE p.is_active = TRUE`;
    const params: any[] = [];

    if (filter?.role) {
      sql += ' AND p.role = ?';
      params.push(filter.role);
    }
    if (filter?.country) {
      sql += ' AND p.country = ?';
      params.push(filter.country);
    }
    if (filter?.search) {
      sql += ' AND (p.name LIKE ? OR p.short_name LIKE ?)';
      params.push(`%${filter.search}%`, `%${filter.search}%`);
    }

    sql += ' ORDER BY p.base_price_credits DESC, p.batting_skill DESC';

    const rows = await query<RowDataPacket>(sql, params);
    return rows.map((r) => ({
      ...r,
      form: {
        id: 0,
        player_id: r.id,
        matches_last_5: 5,
        runs_last_5: r.runs_last_5 || 0,
        balls_last_5: r.balls_last_5 || 0,
        batting_average: Number(r.batting_average || 0),
        batting_strike_rate: Number(r.batting_strike_rate || 0),
        wickets_last_5: r.wickets_last_5 || 0,
        overs_last_5: Number(r.overs_last_5 || 0),
        bowling_economy: Number(r.bowling_economy || 0),
        recent_form_rating: Number(r.recent_form_rating || 7.5),
        verified_playing_status: r.verified_playing_status || 'ACTIVE_SQUAD',
        data_source: r.data_source || 'CRICBUZZ_ADAPTER',
        last_updated_at: r.last_updated_at || new Date(),
      },
    })) as CricketPlayerRow[];
  }

  static async getPlayerById(playerId: number): Promise<CricketPlayerRow | null> {
    const row = await queryOne<RowDataPacket>(
      `SELECT p.*,
              f.runs_last_5, f.balls_last_5, f.batting_average, f.batting_strike_rate,
              f.wickets_last_5, f.overs_last_5, f.bowling_economy, f.recent_form_rating,
              f.verified_playing_status, f.data_source, f.last_updated_at
       FROM cricket_players p
       LEFT JOIN cricket_player_form_snapshots f ON f.player_id = p.id
       WHERE p.id = ?`,
      [playerId]
    );

    if (!row) return null;

    return {
      ...row,
      form: {
        id: 0,
        player_id: row.id,
        matches_last_5: 5,
        runs_last_5: row.runs_last_5 || 0,
        balls_last_5: row.balls_last_5 || 0,
        batting_average: Number(row.batting_average || 0),
        batting_strike_rate: Number(row.batting_strike_rate || 0),
        wickets_last_5: row.wickets_last_5 || 0,
        overs_last_5: Number(row.overs_last_5 || 0),
        bowling_economy: Number(row.bowling_economy || 0),
        recent_form_rating: Number(row.recent_form_rating || 7.5),
        verified_playing_status: row.verified_playing_status || 'ACTIVE_SQUAD',
        data_source: row.data_source || 'CRICBUZZ_ADAPTER',
        last_updated_at: row.last_updated_at || new Date(),
      },
    } as CricketPlayerRow;
  }

  // ==========================================
  // AUCTION LOTS & BIDDING
  // ==========================================

  static async getAuctionLots(tournamentId: number): Promise<CricketAuctionLotRow[]> {
    const rows = await query<RowDataPacket>(
      `SELECT l.*, 
              p.name as player_name, p.short_name as player_short_name, p.country as player_country,
              p.role as player_role, p.batting_style, p.bowling_style, p.batting_skill, p.bowling_skill, p.fielding_skill, p.avatar_url,
              f.runs_last_5, f.wickets_last_5, f.batting_strike_rate, f.bowling_economy, f.recent_form_rating,
              cp.team_name as current_bidder_team, u.name as current_bidder_name
       FROM cricket_auction_lots l
       JOIN cricket_players p ON p.id = l.player_id
       LEFT JOIN cricket_player_form_snapshots f ON f.player_id = p.id
       LEFT JOIN cricket_participants cp ON cp.id = l.current_bidder_participant_id
       LEFT JOIN users u ON u.id = cp.user_id
       WHERE l.tournament_id = ?
       ORDER BY l.lot_number ASC`,
      [tournamentId]
    );

    return rows.map((r) => ({
      ...r,
      player: {
        id: r.player_id,
        uuid: '',
        name: r.player_name,
        short_name: r.player_short_name,
        country: r.player_country,
        role: r.player_role,
        batting_style: r.batting_style,
        bowling_style: r.bowling_style,
        base_price_credits: r.base_price_credits,
        batting_skill: r.batting_skill,
        bowling_skill: r.bowling_skill,
        fielding_skill: r.fielding_skill,
        avatar_url: r.avatar_url || null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
        form: {
          id: 0,
          player_id: r.player_id,
          matches_last_5: 5,
          runs_last_5: r.runs_last_5 || 0,
          balls_last_5: 0,
          batting_average: 0,
          batting_strike_rate: Number(r.batting_strike_rate || 0),
          wickets_last_5: r.wickets_last_5 || 0,
          overs_last_5: 0,
          bowling_economy: Number(r.bowling_economy || 0),
          recent_form_rating: Number(r.recent_form_rating || 7.5),
          verified_playing_status: 'ACTIVE_SQUAD',
          data_source: 'CRICBUZZ_ADAPTER',
          last_updated_at: new Date(),
        },
      },
    })) as CricketAuctionLotRow[];
  }

  static async getAuctionLot(lotId: number): Promise<CricketAuctionLotRow | null> {
    const row = await queryOne<RowDataPacket>(
      `SELECT l.*, 
              p.name as player_name, p.short_name as player_short_name, p.country as player_country,
              p.role as player_role, p.batting_style, p.bowling_style, p.batting_skill, p.bowling_skill, p.fielding_skill, p.avatar_url,
              f.runs_last_5, f.wickets_last_5, f.batting_strike_rate, f.bowling_economy, f.recent_form_rating,
              cp.team_name as current_bidder_team, u.name as current_bidder_name
       FROM cricket_auction_lots l
       JOIN cricket_players p ON p.id = l.player_id
       LEFT JOIN cricket_player_form_snapshots f ON f.player_id = p.id
       LEFT JOIN cricket_participants cp ON cp.id = l.current_bidder_participant_id
       LEFT JOIN users u ON u.id = cp.user_id
       WHERE l.id = ?`,
      [lotId]
    );

    if (!row) return null;

    return {
      ...row,
      player: {
        id: row.player_id,
        uuid: '',
        name: row.player_name,
        short_name: row.player_short_name,
        country: row.player_country,
        role: row.player_role,
        batting_style: row.batting_style,
        bowling_style: row.bowling_style,
        base_price_credits: row.base_price_credits,
        batting_skill: row.batting_skill,
        bowling_skill: row.bowling_skill,
        fielding_skill: row.fielding_skill,
        avatar_url: row.avatar_url || null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
        form: {
          id: 0,
          player_id: row.player_id,
          matches_last_5: 5,
          runs_last_5: row.runs_last_5 || 0,
          balls_last_5: 0,
          batting_average: 0,
          batting_strike_rate: Number(row.batting_strike_rate || 0),
          wickets_last_5: row.wickets_last_5 || 0,
          overs_last_5: 0,
          bowling_economy: Number(row.bowling_economy || 0),
          recent_form_rating: Number(row.recent_form_rating || 7.5),
          verified_playing_status: 'ACTIVE_SQUAD',
          data_source: 'CRICBUZZ_ADAPTER',
          last_updated_at: new Date(),
        },
      },
    } as CricketAuctionLotRow;
  }

  static async getLotBids(lotId: number, limit: number = 20): Promise<CricketAuctionBidRow[]> {
    return query<RowDataPacket>(
      `SELECT b.*, u.name as bidder_name, cp.team_name
       FROM cricket_auction_bids b
       JOIN cricket_participants cp ON cp.id = b.participant_id
       JOIN users u ON u.id = b.user_id
       WHERE b.lot_id = ?
       ORDER BY b.id DESC
       LIMIT ?`,
      [lotId, limit]
    ) as Promise<CricketAuctionBidRow[]>;
  }

  // ==========================================
  // SQUAD & LINEUP QUERIES
  // ==========================================

  static async getSquad(tournamentId: number, participantId: number): Promise<CricketSquadRow[]> {
    const rows = await query<RowDataPacket>(
      `SELECT s.*, 
              p.name as player_name, p.short_name as player_short_name, p.country as player_country,
              p.role as player_role, p.batting_style, p.bowling_style, p.batting_skill, p.bowling_skill, p.fielding_skill, p.avatar_url,
              f.runs_last_5, f.wickets_last_5, f.batting_strike_rate, f.bowling_economy, f.recent_form_rating
       FROM cricket_squads s
       JOIN cricket_players p ON p.id = s.player_id
       LEFT JOIN cricket_player_form_snapshots f ON f.player_id = p.id
       WHERE s.tournament_id = ? AND s.participant_id = ?
       ORDER BY p.role ASC, p.batting_skill DESC`,
      [tournamentId, participantId]
    );

    return rows.map((r) => ({
      ...r,
      player: {
        id: r.player_id,
        uuid: '',
        name: r.player_name,
        short_name: r.player_short_name,
        country: r.player_country,
        role: r.player_role,
        batting_style: r.batting_style,
        bowling_style: r.bowling_style,
        base_price_credits: 0,
        batting_skill: r.batting_skill,
        bowling_skill: r.bowling_skill,
        fielding_skill: r.fielding_skill,
        avatar_url: r.avatar_url || null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
        form: {
          id: 0,
          player_id: r.player_id,
          matches_last_5: 5,
          runs_last_5: r.runs_last_5 || 0,
          balls_last_5: 0,
          batting_average: 0,
          batting_strike_rate: Number(r.batting_strike_rate || 0),
          wickets_last_5: r.wickets_last_5 || 0,
          overs_last_5: 0,
          bowling_economy: Number(r.bowling_economy || 0),
          recent_form_rating: Number(r.recent_form_rating || 7.5),
          verified_playing_status: 'ACTIVE_SQUAD',
          data_source: 'CRICBUZZ_ADAPTER',
          last_updated_at: new Date(),
        },
      },
    })) as CricketSquadRow[];
  }

  static async getLineup(tournamentId: number, participantId: number): Promise<CricketLineupRow[]> {
    const rows = await query<RowDataPacket>(
      `SELECT l.*, 
              p.name as player_name, p.short_name as player_short_name, p.country as player_country,
              p.role as player_role, p.batting_style, p.bowling_style, p.batting_skill, p.bowling_skill, p.fielding_skill
       FROM cricket_lineups l
       JOIN cricket_players p ON p.id = l.player_id
       WHERE l.tournament_id = ? AND l.participant_id = ?
       ORDER BY l.batting_order_pos ASC`,
      [tournamentId, participantId]
    );

    return rows.map((r) => ({
      ...r,
      is_captain: Boolean(r.is_captain),
      is_vice_captain: Boolean(r.is_vice_captain),
      is_wicketkeeper: Boolean(r.is_wicketkeeper),
      player: {
        id: r.player_id,
        uuid: '',
        name: r.player_name,
        short_name: r.player_short_name,
        country: r.player_country,
        role: r.player_role,
        batting_style: r.batting_style,
        bowling_style: r.bowling_style,
        base_price_credits: 0,
        batting_skill: r.batting_skill,
        bowling_skill: r.bowling_skill,
        fielding_skill: r.fielding_skill,
        avatar_url: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    })) as CricketLineupRow[];
  }

  static async getBowlingPlan(tournamentId: number, participantId: number): Promise<CricketBowlingPlanRow[]> {
    const rows = await query<RowDataPacket>(
      `SELECT bp.*, 
              p.name as bowler_name, p.short_name as bowler_short_name, p.role as bowler_role,
              p.bowling_style, p.bowling_skill
       FROM cricket_bowling_plans bp
       JOIN cricket_players p ON p.id = bp.bowler_player_id
       WHERE bp.tournament_id = ? AND bp.participant_id = ?
       ORDER BY bp.over_number ASC`,
      [tournamentId, participantId]
    );

    return rows.map((r) => ({
      ...r,
      bowler: {
        id: r.bowler_player_id,
        uuid: '',
        name: r.bowler_name,
        short_name: r.bowler_short_name,
        country: '',
        role: r.bowler_role,
        batting_style: '',
        bowling_style: r.bowling_style,
        base_price_credits: 0,
        batting_skill: 0,
        bowling_skill: r.bowling_skill,
        fielding_skill: 0,
        avatar_url: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    })) as CricketBowlingPlanRow[];
  }

  // ==========================================
  // MATCHES & SIMULATION QUERIES
  // ==========================================

  static async getMatchById(matchId: number): Promise<CricketMatchRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT m.*, 
              hp.team_name as home_team_name, ap.team_name as away_team_name
       FROM cricket_matches m
       JOIN cricket_participants hp ON hp.id = m.home_participant_id
       JOIN cricket_participants ap ON ap.id = m.away_participant_id
       WHERE m.id = ?`,
      [matchId]
    ) as Promise<CricketMatchRow | null>;
  }

  static async getMatchesByTournament(tournamentId: number): Promise<CricketMatchRow[]> {
    return query<RowDataPacket>(
      `SELECT m.*, 
              hp.team_name as home_team_name, ap.team_name as away_team_name
       FROM cricket_matches m
       JOIN cricket_participants hp ON hp.id = m.home_participant_id
       JOIN cricket_participants ap ON ap.id = m.away_participant_id
       WHERE m.tournament_id = ?
       ORDER BY m.match_number ASC`,
      [tournamentId]
    ) as Promise<CricketMatchRow[]>;
  }

  static async getMatchInnings(matchId: number): Promise<CricketMatchInningsRow[]> {
    return query<RowDataPacket>(
      `SELECT mi.*, 
              bp.team_name as batting_team_name, blp.team_name as bowling_team_name
       FROM cricket_match_innings mi
       JOIN cricket_participants bp ON bp.id = mi.batting_participant_id
       JOIN cricket_participants blp ON blp.id = mi.bowling_participant_id
       WHERE mi.match_id = ?
       ORDER BY mi.innings_number ASC`,
      [matchId]
    ) as Promise<CricketMatchInningsRow[]>;
  }

  static async getMatchDeliveries(matchId: number, inningsId?: number, limit: number = 150): Promise<CricketMatchDeliveryRow[]> {
    let sql = `SELECT d.*, 
                      b.short_name as bowler_name, s.short_name as striker_name, ns.short_name as non_striker_name,
                      dp.short_name as dismissed_name
               FROM cricket_match_deliveries d
               JOIN cricket_players b ON b.id = d.bowler_player_id
               JOIN cricket_players s ON s.id = d.striker_player_id
               JOIN cricket_players ns ON ns.id = d.non_striker_player_id
               LEFT JOIN cricket_players dp ON dp.id = d.dismissed_player_id
               WHERE d.match_id = ?`;
    const params: any[] = [matchId];

    if (inningsId) {
      sql += ' AND d.innings_id = ?';
      params.push(inningsId);
    }

    sql += ' ORDER BY d.id ASC LIMIT ?';
    params.push(limit);

    return query<RowDataPacket>(sql, params) as Promise<CricketMatchDeliveryRow[]>;
  }

  static async getMatchPlayerStats(matchId: number, inningsId?: number): Promise<CricketMatchPlayerStatRow[]> {
    let sql = `SELECT ps.*, p.name as player_name, p.role as player_role
               FROM cricket_match_player_stats ps
               JOIN cricket_players p ON p.id = ps.player_id
               WHERE ps.match_id = ?`;
    const params: any[] = [matchId];

    if (inningsId) {
      sql += ' AND ps.innings_id = ?';
      params.push(inningsId);
    }

    sql += ' ORDER BY ps.innings_id ASC, ps.runs_scored DESC, ps.wickets_taken DESC';

    return query<RowDataPacket>(sql, params) as Promise<CricketMatchPlayerStatRow[]>;
  }

  // ==========================================
  // STANDINGS & LEADERBOARD
  // ==========================================

  static async getTournamentStandings(tournamentId: number): Promise<CricketTournamentStandingRow[]> {
    return query<RowDataPacket>(
      `SELECT s.*, cp.team_name, u.name as user_name
       FROM cricket_tournament_standings s
       JOIN cricket_participants cp ON cp.id = s.participant_id
       JOIN users u ON u.id = cp.user_id
       WHERE s.tournament_id = ?
       ORDER BY s.points DESC, s.net_run_rate DESC, s.matches_won DESC`,
      [tournamentId]
    ) as Promise<CricketTournamentStandingRow[]>;
  }

  static async getStandings(tournamentId: number): Promise<CricketTournamentStandingRow[]> {
    return this.getTournamentStandings(tournamentId);
  }

  // ==========================================
  // AUDIT LOG
  // ==========================================

  static async logAudit(data: {
    tournamentId?: number | null;
    action: string;
    userId?: number | null;
    role?: string;
    reason?: string | null;
    details?: any;
  }): Promise<void> {
    try {
      await execute(
        `INSERT INTO cricket_game_audit_logs (
          tournament_id, action, performed_by_user_id, performed_by_role, reason, details_json
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          data.tournamentId || null,
          data.action,
          data.userId || null,
          data.role || 'USER',
          data.reason || null,
          data.details ? JSON.stringify(data.details) : null,
        ]
      );
    } catch (err) {
      console.error('Failed to write cricket audit log:', err);
    }
  }
}
