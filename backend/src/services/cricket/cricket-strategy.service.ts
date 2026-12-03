import { withTransaction, query, execute, queryOne } from '../../config/db.js';
import { CricketRepository } from '../../repositories/cricket.repository.js';
import { ApiError } from '../../utils/api-error.js';
import { RowDataPacket } from 'mysql2';
import { getIO } from '../../socket.js';

export interface StrategyPayload {
  playingXI: Array<{
    playerId: number;
    battingOrderPos: number; // 1 to 11
    isCaptain: boolean;
    isViceCaptain: boolean;
    isWicketkeeper: boolean;
    roleLabel?: string;
  }>;
  bowlingPlan: Array<{
    overNumber: number; // 1 to 20
    bowlerPlayerId: number;
  }>;
}

export class CricketStrategyService {
  /**
   * Validate and submit full Playing XI, batting order, and 20-over bowling plan
   */
  static async submitStrategy(params: {
    tournamentId: number;
    userId: number;
    strategy: StrategyPayload;
  }) {
    const { tournamentId, userId, strategy } = params;
    const { playingXI, bowlingPlan } = strategy;

    if (!playingXI || !Array.isArray(playingXI) || playingXI.length !== 11) {
      throw ApiError.badRequest('Playing XI must contain exactly 11 players.');
    }

    if (!bowlingPlan || !Array.isArray(bowlingPlan) || bowlingPlan.length !== 20) {
      throw ApiError.badRequest('Bowling plan must allocate all 20 overs (Over 1 through Over 20).');
    }

    const tournament = await CricketRepository.findTournamentById(tournamentId);
    if (!tournament) throw ApiError.notFound('Tournament not found');

    if (tournament.status !== 'SQUAD_SELECTION' && tournament.status !== 'WAITING') {
      throw ApiError.badRequest('Strategy submission is only allowed during the Squad Selection phase.');
    }

    const participant = await CricketRepository.getParticipant(tournamentId, userId);
    if (!participant) {
      throw ApiError.badRequest('You are not a participant in this tournament.');
    }

    // 1. Verify all 11 players belong to THIS participant's squad
    const squad = await CricketRepository.getSquad(tournamentId, participant.id);
    const squadPlayerIds = new Set(squad.map((s) => s.player_id));

    const selectedPlayerIds = playingXI.map((p) => p.playerId);
    const uniqueSelected = new Set(selectedPlayerIds);
    if (uniqueSelected.size !== 11) {
      throw ApiError.badRequest('Duplicate players detected in Playing XI selection.');
    }

    for (const pid of selectedPlayerIds) {
      if (!squadPlayerIds.has(pid)) {
        throw ApiError.badRequest(`Player ID ${pid} is not in your acquired squad.`);
      }
    }

    // 2. Validate Captain, Vice-Captain, Wicketkeeper
    const captains = playingXI.filter((p) => p.isCaptain);
    const viceCaptains = playingXI.filter((p) => p.isViceCaptain);
    const wicketkeepers = playingXI.filter((p) => p.isWicketkeeper);

    if (captains.length !== 1) {
      throw ApiError.badRequest('You must select exactly one Captain.');
    }
    if (viceCaptains.length !== 1) {
      throw ApiError.badRequest('You must select exactly one Vice-Captain.');
    }
    if (captains[0].playerId === viceCaptains[0].playerId) {
      throw ApiError.badRequest('Captain and Vice-Captain must be two different players.');
    }
    if (wicketkeepers.length !== 1) {
      throw ApiError.badRequest('You must select exactly one Wicketkeeper.');
    }

    // Verify wicketkeeper eligibility
    const wkPlayer = squad.find((s) => s.player_id === wicketkeepers[0].playerId);
    if (wkPlayer?.player?.role !== 'WICKET_KEEPER') {
      throw ApiError.badRequest(
        `Selected wicketkeeper (${wkPlayer?.player?.name}) must have the WICKET_KEEPER role.`
      );
    }

    // 3. Validate Batting Order positions 1 to 11
    const orderPositions = playingXI.map((p) => Number(p.battingOrderPos)).sort((a, b) => a - b);
    for (let i = 0; i < 11; i++) {
      if (orderPositions[i] !== i + 1) {
        throw ApiError.badRequest('Batting order must have distinct positions from 1 to 11.');
      }
    }

    // 4. Validate 20-Over Bowling Plan
    // A. Check overs 1 to 20
    const overNumbers = bowlingPlan.map((b) => Number(b.overNumber)).sort((a, b) => a - b);
    for (let i = 0; i < 20; i++) {
      if (overNumbers[i] !== i + 1) {
        throw ApiError.badRequest('Bowling plan must contain all overs from 1 to 20 sequentially.');
      }
    }

    // B. Check that every bowler is in Playing XI
    const bowlerCounts: Record<number, number> = {};
    const sortedPlan = [...bowlingPlan].sort((a, b) => a.overNumber - b.overNumber);

    for (let i = 0; i < sortedPlan.length; i++) {
      const bOver = sortedPlan[i];
      const bId = bOver.bowlerPlayerId;

      if (!uniqueSelected.has(bId)) {
        throw ApiError.badRequest(`Bowler assigned to Over ${bOver.overNumber} must be in your Playing XI.`);
      }

      // Check wicketkeeper is not bowling
      if (bId === wicketkeepers[0].playerId) {
        throw ApiError.badRequest(`Designated wicketkeeper cannot be assigned to bowl Over ${bOver.overNumber}.`);
      }

      // Check max 4 overs per bowler
      bowlerCounts[bId] = (bowlerCounts[bId] || 0) + 1;
      if (bowlerCounts[bId] > 4) {
        const bowlerPlayer = squad.find((s) => s.player_id === bId);
        throw ApiError.badRequest(
          `Bowler ${bowlerPlayer?.player?.name || bId} exceeded maximum 4 overs limit (${bowlerCounts[bId]} overs allocated).`
        );
      }

      // Check no consecutive overs for the same bowler
      if (i > 0) {
        const prevBowlerId = sortedPlan[i - 1].bowlerPlayerId;
        if (bId === prevBowlerId) {
          const bowlerPlayer = squad.find((s) => s.player_id === bId);
          throw ApiError.badRequest(
            `Illegal consecutive overs: ${bowlerPlayer?.player?.name || bId} cannot bowl Over ${sortedPlan[i - 1].overNumber} and Over ${bOver.overNumber} back-to-back.`
          );
        }
      }
    }

    // Check minimum 5 bowlers used for 20 overs
    const uniqueBowlers = Object.keys(bowlerCounts).length;
    if (uniqueBowlers < 5) {
      throw ApiError.badRequest('A minimum of 5 distinct bowlers must be used across 20 overs.');
    }

    // 5. Atomic persistence of Lineup and Bowling Plan
    return await withTransaction(async (conn) => {
      // Clear previous lineup & bowling plan
      await conn.query(
        'DELETE FROM cricket_lineups WHERE tournament_id = ? AND participant_id = ?',
        [tournamentId, participant.id]
      );
      await conn.query(
        'DELETE FROM cricket_bowling_plans WHERE tournament_id = ? AND participant_id = ?',
        [tournamentId, participant.id]
      );

      // Insert Playing XI
      for (const p of playingXI) {
        let roleLabel = 'MIDDLE_ORDER';
        if (p.battingOrderPos <= 2) roleLabel = 'OPENER';
        else if (p.battingOrderPos === 3) roleLabel = 'TOP_ORDER';
        else if (p.battingOrderPos >= 7 && p.battingOrderPos <= 8) roleLabel = 'FINISHER';
        else if (p.battingOrderPos >= 9) roleLabel = 'LOWER_ORDER';

        await conn.query(
          `INSERT INTO cricket_lineups (
            tournament_id, participant_id, player_id, batting_order_pos,
            is_captain, is_vice_captain, is_wicketkeeper, role_label
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            tournamentId,
            participant.id,
            p.playerId,
            p.battingOrderPos,
            p.isCaptain,
            p.isViceCaptain,
            p.isWicketkeeper,
            p.roleLabel || roleLabel,
          ]
        );
      }

      // Insert 20-Over Bowling Plan
      for (const b of bowlingPlan) {
        await conn.query(
          `INSERT INTO cricket_bowling_plans (tournament_id, participant_id, over_number, bowler_player_id)
           VALUES (?, ?, ?, ?)`,
          [tournamentId, participant.id, b.overNumber, b.bowlerPlayerId]
        );
      }

      // Mark strategy submitted
      await conn.query(
        'UPDATE cricket_participants SET strategy_submitted = TRUE WHERE id = ?',
        [participant.id]
      );

      // 6. Check if all participants submitted strategies
      const [allParts] = await conn.query<RowDataPacket[]>(
        'SELECT id, team_name, strategy_submitted FROM cricket_participants WHERE tournament_id = ?',
        [tournamentId]
      );

      const allSubmitted = allParts.every((p) => p.strategy_submitted);

      try {
        getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:strategy_submitted', {
          tournamentId,
          participantId: participant.id,
          teamName: participant.team_name,
          allSubmitted,
        });
      } catch {}

      // If all participants submitted, lock tournament and create initial match fixture
      if (allSubmitted && allParts.length >= 2) {
        await this.lockAndScheduleMatch(conn, tournament, allParts);
      }

      await CricketRepository.logAudit({
        tournamentId,
        action: 'STRATEGY_SUBMITTED',
        userId,
        details: { teamName: participant.team_name, uniqueBowlers },
      });

      return {
        success: true,
        message: 'Playing XI and 20-over bowling plan successfully locked!',
        allSubmitted,
      };
    });
  }

  /**
   * Helper to schedule the match when all teams have submitted strategy
   */
  private static async lockAndScheduleMatch(conn: any, tournament: any, participants: any[]) {
    // 1. Lock tournament strategy
    await conn.query(
      "UPDATE cricket_tournaments SET status = 'LIVE_MATCH' WHERE id = ?",
      [tournament.id]
    );

    // 2. Schedule Match 1 (Home = Part 1, Away = Part 2)
    const homePart = participants[0];
    const awayPart = participants[1];
    const pitchTypes = ['BALANCED', 'BATTING_PARADISE', 'BOWLING_GREEN', 'SPIN_FRIENDLY'];
    const randomPitch = pitchTypes[Math.floor(Math.random() * pitchTypes.length)];
    const seed = Date.now();

    const [mRes] = await conn.query(
      `INSERT INTO cricket_matches (
        tournament_id, match_number, home_participant_id, away_participant_id,
        pitch_type, status, current_innings, simulation_version, simulation_seed
      ) VALUES (?, 1, ?, ?, ?, 'SCHEDULED', 1, 'v1.0.0', ?)`,
      [tournament.id, homePart.id, awayPart.id, randomPitch, seed]
    );
    const matchId = mRes.insertId;

    try {
      getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:match_scheduled', {
        tournamentId: tournament.id,
        matchId,
        homeTeam: homePart.team_name,
        awayTeam: awayPart.team_name,
        pitchType: randomPitch,
      });
    } catch {}
  }
}
