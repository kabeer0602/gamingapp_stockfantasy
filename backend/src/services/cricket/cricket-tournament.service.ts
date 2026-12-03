import { randomUUID } from 'crypto';
import { withTransaction, query, execute, queryOne } from '../../config/db.js';
import { CricketRepository } from '../../repositories/cricket.repository.js';
import { ApiError } from '../../utils/api-error.js';
import { RowDataPacket } from 'mysql2';
import { getIO } from '../../socket.js';
import { CricketTournamentRow, CricketTournamentStatus } from '../../types/db.types.js';

export class CricketTournamentService {
  /**
   * Create a new Cricket Auction Tournament Room
   */
  static async createTournament(params: {
    userId?: number;
    creatorUserId?: number;
    title: string;
    format?: string;
    maxParticipants?: number;
    virtualPurseCredits?: number;
    bidTimerSeconds?: number;
    entryFeeInr?: number;
    teamName?: string;
    rules?: any;
    isPrivate?: boolean;
  }) {
    const userId = params.userId || params.creatorUserId;
    if (!userId) {
      throw ApiError.badRequest('User ID is required to create a tournament');
    }
    const title = params.title?.trim() || 'Premier Cricket Auction Trophy';
    const format = params.format || 'T20';
    const maxParticipants = params.maxParticipants ? Math.min(16, Math.max(2, Number(params.maxParticipants))) : 8;
    const virtualPurse = params.virtualPurseCredits ? Number(params.virtualPurseCredits) : 1000;
    const bidTimer = params.bidTimerSeconds ? Math.min(60, Math.max(10, Number(params.bidTimerSeconds))) : 15;
    const teamName = params.teamName?.trim() || 'My XI Warriors';

    // Phase 3 Compliance Check:
    // Any entry fee > 0 requires documented legal approval flag in application_settings
    const entryFeeInr = Number(params.entryFeeInr || 0);
    if (entryFeeInr > 0) {
      const setting = await queryOne<RowDataPacket>(
        "SELECT setting_value FROM application_settings WHERE setting_key = 'cricket_paid_contributions_enabled'"
      );
      const isPaidEnabled = setting?.setting_value === 'true';
      if (!isPaidEnabled) {
        throw ApiError.badRequest(
          'Paid tournament entry contributions are currently disabled pending qualified legal approval. Please join in Free-to-Play mode with zero entry fee.'
        );
      }
    }

    const roomCode = 'CRIC-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const tournamentUuid = randomUUID();

    const rulesJson = JSON.stringify({
      maxSquad: 15,
      playingXI: 11,
      maxOversPerBowler: 4,
      oversPerInnings: 20,
      antiSnipingSeconds: 5,
      legalClassification: entryFeeInr > 0 ? 'PAID_CONTRIBUTION' : 'FREE_TO_PLAY_SKILL_BASED',
      ...(params.rules || {}),
    });

    return await withTransaction(async (conn) => {
      // 1. Insert tournament
      const [tRes] = await conn.query<any>(
        `INSERT INTO cricket_tournaments (
          uuid, room_code, title, format, overs_per_innings, max_participants,
          virtual_purse_credits, bid_timer_seconds, entry_fee_inr, is_free_to_play,
          status, created_by_user_id, rules_json
        ) VALUES (?, ?, ?, ?, 20, ?, ?, ?, ?, ?, 'WAITING', ?, ?)`,
        [
          tournamentUuid,
          roomCode,
          title,
          format,
          maxParticipants,
          virtualPurse,
          bidTimer,
          entryFeeInr,
          entryFeeInr === 0,
          userId,
          rulesJson,
        ]
      );
      const tournamentId = tRes.insertId;

      // 2. Creator automatically joins as first participant
      await conn.query(
        `INSERT INTO cricket_participants (tournament_id, user_id, team_name, purse_remaining, is_ready)
         VALUES (?, ?, ?, ?, FALSE)`,
        [tournamentId, userId, teamName, virtualPurse]
      );

      // 3. Create initial Auction Lots for this tournament from the 350-player catalogue (up to 120 lots)
      const [players] = await conn.query<RowDataPacket[]>(
        'SELECT id, base_price_credits FROM cricket_players WHERE is_active = TRUE ORDER BY base_price_credits DESC, batting_skill DESC LIMIT 120'
      );

      let lotNum = 1;
      for (const pl of players) {
        await conn.query(
          `INSERT INTO cricket_auction_lots (tournament_id, player_id, lot_number, base_price_credits, status)
           VALUES (?, ?, ?, ?, 'PENDING')`,
          [tournamentId, pl.id, lotNum++, pl.base_price_credits]
        );
      }

      await CricketRepository.logAudit({
        tournamentId,
        action: 'TOURNAMENT_CREATED',
        userId: params.userId,
        details: { roomCode, maxParticipants, virtualPurse, entryFeeInr },
      });

      return {
        id: tournamentId,
        tournamentId,
        room_code: roomCode,
        roomCode,
        title,
        maxParticipants,
        virtualPurse,
        entryFeeInr,
        entry_fee_inr: entryFeeInr,
      };
    });
  }

  /**
   * Join an existing tournament
   */
  static async joinTournament(params: {
    roomCode: string;
    userId: number;
    teamName?: string;
  }) {
    const tournament = await CricketRepository.findTournamentByCode(params.roomCode);
    if (!tournament) throw ApiError.notFound('Tournament room not found');

    if (tournament.status !== 'WAITING') {
      throw ApiError.badRequest('This tournament has already started or is completed.');
    }

    const participants = await CricketRepository.getParticipants(tournament.id);
    if (participants.some((p) => p.user_id === params.userId)) {
      return { message: 'Already joined', tournamentId: tournament.id, roomCode: tournament.room_code };
    }

    if (participants.length >= tournament.max_participants) {
      throw ApiError.badRequest(`Tournament room is full (Capacity: ${tournament.max_participants} players).`);
    }

    const teamName = params.teamName?.trim() || `Team ${participants.length + 1}`;
    const partId = await CricketRepository.addParticipant(
      tournament.id,
      params.userId,
      teamName,
      tournament.virtual_purse_credits
    );

    // Broadcast new participant to tournament room
    try {
      const io = getIO();
      const payload = {
        tournamentId: tournament.id,
        participantId: partId,
        userId: params.userId,
        teamName,
        totalParticipants: participants.length + 1,
      };
      io?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:participant_joined', payload);
      io?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:state_changed', payload);
    } catch {}

    await CricketRepository.logAudit({
      tournamentId: tournament.id,
      action: 'PARTICIPANT_JOINED',
      userId: params.userId,
      details: { teamName },
    });

    return { tournamentId: tournament.id, roomCode: tournament.room_code, teamName, participantId: partId };
  }

  /**
   * Set participant readiness and auto-check start condition
   */
  static async setReady(tournamentIdOrCode: number | string, userId: number, isReady: boolean) {
    const tournament =
      typeof tournamentIdOrCode === 'number'
        ? await CricketRepository.findTournamentById(tournamentIdOrCode)
        : await CricketRepository.findTournamentByCode(tournamentIdOrCode);

    if (!tournament) throw ApiError.notFound('Tournament not found');
    if (tournament.status !== 'WAITING') {
      throw ApiError.badRequest('Tournament is not in waiting state.');
    }

    await CricketRepository.setParticipantReady(tournament.id, userId, isReady);
    const participants = await CricketRepository.getParticipants(tournament.id);

    // Broadcast readiness update
    try {
      const io = getIO();
      const payload = {
        tournamentId: tournament.id,
        userId,
        isReady,
        participants,
      };
      io?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:readiness_updated', payload);
      io?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:participant_ready', payload);
      io?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:state_changed', payload);
    } catch {}

    // Auto-start auction if minimum 2 players have joined and all are ready
    const minPlayers = 2;
    const allReady = participants.length >= minPlayers && participants.every((p) => p.is_ready);

    if (allReady) {
      await this.startAuction(tournament.id);
    }

    return { success: true, allReady };
  }

  /**
   * Start the Live Auction phase
   */
  static async startAuction(tournamentId: number) {
    const tournament = await CricketRepository.findTournamentById(tournamentId);
    if (!tournament || tournament.status !== 'WAITING') return;

    // 1. Activate the first lot
    const lots = await CricketRepository.getAuctionLots(tournamentId);
    const firstLot = lots[0];

    await withTransaction(async (conn) => {
      // Set tournament status to AUCTION
      await conn.query(
        "UPDATE cricket_tournaments SET status = 'AUCTION', current_lot_id = ? WHERE id = ?",
        [firstLot ? firstLot.id : null, tournamentId]
      );

      if (firstLot) {
        const timerSecs = tournament.bid_timer_seconds || 15;
        const now = new Date();
        const endsAt = new Date(now.getTime() + timerSecs * 1000);

        await conn.query(
          "UPDATE cricket_auction_lots SET status = 'ACTIVE', timer_seconds_remaining = ?, started_at = ?, ends_at = ? WHERE id = ?",
          [timerSecs, now, endsAt, firstLot.id]
        );
      }
    });

    try {
      getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:auction_started', {
        tournamentId,
        currentLotId: firstLot?.id,
      });
      getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:state_changed', {
        tournamentId,
        status: 'AUCTION',
      });
    } catch {}

    await CricketRepository.logAudit({
      tournamentId,
      action: 'AUCTION_STARTED',
      details: { totalLots: lots.length },
    });
  }

  /**
   * Get full details of a tournament room
   */
  static async getTournamentDetails(tournamentIdOrCode: number | string, currentUserId?: number) {
    const tournament =
      typeof tournamentIdOrCode === 'number'
        ? await CricketRepository.findTournamentById(tournamentIdOrCode, currentUserId)
        : await CricketRepository.findTournamentByCode(tournamentIdOrCode, currentUserId);

    if (!tournament) throw ApiError.notFound('Tournament not found');

    const participants = await CricketRepository.getParticipants(tournament.id);
    const lots = await CricketRepository.getAuctionLots(tournament.id);
    const activeLot = lots.find((l) => l.status === 'ACTIVE') || (tournament.current_lot_id ? lots.find((l) => l.id === tournament.current_lot_id) : null);
    const standings = await CricketRepository.getTournamentStandings(tournament.id);
    const matches = await CricketRepository.getMatchesByTournament(tournament.id);

    const mappedParticipants = participants.map((p) => ({
      ...p,
      is_current_user: currentUserId ? p.user_id === currentUserId : false,
    }));

    return {
      tournament: {
        ...tournament,
        is_creator: currentUserId ? tournament.created_by_user_id === currentUserId : false,
      },
      participants: mappedParticipants,
      lots,
      activeLot: activeLot || null,
      standings,
      matches,
      current_user_id: currentUserId || null,
    };
  }

  /**
   * List tournaments with filters
   */
  static async listTournaments(params: { status?: string; currentUserId?: number; limit?: number }) {
    return await CricketRepository.listTournaments(params);
  }
}
