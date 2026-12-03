import { withTransaction, query, execute, queryOne } from '../../config/db.js';
import { CricketRepository } from '../../repositories/cricket.repository.js';
import { ApiError } from '../../utils/api-error.js';
import { RowDataPacket } from 'mysql2';
import { getIO } from '../../socket.js';

// Simple deterministic Linear Congruential PRNG
class SeededRandom {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed % 2147483647;
    if (this.seed <= 0) this.seed += 2147483646;
  }
  next(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }
}

export class CricketSimulationService {
  /**
   * Run full or incremental match simulation
   */
  static async simulateMatch(matchId: number) {
    const match = await CricketRepository.getMatchById(matchId);
    if (!match) throw ApiError.notFound('Match not found');

    if (match.status === 'COMPLETED') {
      return await this.getMatchState(matchId);
    }

    const tournament = await CricketRepository.findTournamentById(match.tournament_id);
    if (!tournament) throw ApiError.notFound('Tournament not found');

    // Load Lineups & Bowling Plans for both teams
    const homeLineup = await CricketRepository.getLineup(match.tournament_id, match.home_participant_id);
    const awayLineup = await CricketRepository.getLineup(match.tournament_id, match.away_participant_id);

    const homeBowlingPlan = await CricketRepository.getBowlingPlan(match.tournament_id, match.home_participant_id);
    const awayBowlingPlan = await CricketRepository.getBowlingPlan(match.tournament_id, match.away_participant_id);

    if (homeLineup.length !== 11 || awayLineup.length !== 11) {
      throw ApiError.badRequest('Both teams must have exactly 11 players in their Playing XI.');
    }
    if (homeBowlingPlan.length !== 20 || awayBowlingPlan.length !== 20) {
      throw ApiError.badRequest('Both teams must have full 20-over bowling plans allocated.');
    }

    const rng = new SeededRandom(match.simulation_seed || Date.now());

    const txResult = await withTransaction(async (conn) => {
      // 1. Conduct Toss if not yet decided
      let tossWinnerId = match.toss_winner_id;
      let tossDecision = match.toss_decision;

      if (!tossWinnerId || !tossDecision) {
        tossWinnerId = rng.next() > 0.5 ? match.home_participant_id : match.away_participant_id;
        tossDecision = rng.next() > 0.4 ? 'BAT' : 'BOWL';

        await conn.query(
          'UPDATE cricket_matches SET toss_winner_id = ?, toss_decision = ? WHERE id = ?',
          [tossWinnerId, tossDecision, matchId]
        );
      }

      // Determine who bats first
      let teamBattingFirstId: number;
      let teamBowlingFirstId: number;

      if (tossDecision === 'BAT') {
        teamBattingFirstId = tossWinnerId;
        teamBowlingFirstId = tossWinnerId === match.home_participant_id ? match.away_participant_id : match.home_participant_id;
      } else {
        teamBowlingFirstId = tossWinnerId;
        teamBattingFirstId = tossWinnerId === match.home_participant_id ? match.away_participant_id : match.home_participant_id;
      }

      // 2. Simulate Innings 1
      const inn1Result = await this.simulateInnings({
        conn,
        matchId,
        inningsNumber: 1,
        battingParticipantId: teamBattingFirstId,
        bowlingParticipantId: teamBowlingFirstId,
        battingLineup: teamBattingFirstId === match.home_participant_id ? homeLineup : awayLineup,
        bowlingPlan: teamBowlingFirstId === match.home_participant_id ? homeBowlingPlan : awayBowlingPlan,
        pitchType: match.pitch_type,
        target: null,
        rng,
      });

      const targetRuns = inn1Result.totalRuns + 1;

      // 3. Simulate Innings 2 (Chase)
      const inn2Result = await this.simulateInnings({
        conn,
        matchId,
        inningsNumber: 2,
        battingParticipantId: teamBowlingFirstId,
        bowlingParticipantId: teamBattingFirstId,
        battingLineup: teamBowlingFirstId === match.home_participant_id ? homeLineup : awayLineup,
        bowlingPlan: teamBattingFirstId === match.home_participant_id ? homeBowlingPlan : awayBowlingPlan,
        pitchType: match.pitch_type,
        target: targetRuns,
        rng,
      });

      // 4. Determine Winner & Margin
      let winnerParticipantId: number | null = null;
      let winMargin = '';

      if (inn2Result.totalRuns >= targetRuns) {
        // Chasing team won
        winnerParticipantId = teamBowlingFirstId;
        const wicketsRemaining = 10 - inn2Result.totalWickets;
        winMargin = `Won by ${wicketsRemaining} wicket${wicketsRemaining > 1 ? 's' : ''}`;
      } else if (inn1Result.totalRuns > inn2Result.totalRuns) {
        // Defending team won
        winnerParticipantId = teamBattingFirstId;
        const runsMargin = inn1Result.totalRuns - inn2Result.totalRuns;
        winMargin = `Won by ${runsMargin} run${runsMargin > 1 ? 's' : ''}`;
      } else {
        winMargin = 'Match Tied';
      }

      // 5. Conclude Match
      await conn.query(
        `UPDATE cricket_matches
         SET status = 'COMPLETED',
             target_runs = ?,
             winner_participant_id = ?,
             win_margin = ?,
             completed_at = NOW()
         WHERE id = ?`,
        [targetRuns, winnerParticipantId, winMargin, matchId]
      );

      // 6. Update Tournament Standings
      await this.updateStandings(conn, match.tournament_id, match.home_participant_id, match.away_participant_id, winnerParticipantId, inn1Result, inn2Result);

      // 7. Update Tournament status to COMPLETED if all matches done
      await conn.query(
        "UPDATE cricket_tournaments SET status = 'COMPLETED', winner_participant_id = ? WHERE id = ?",
        [winnerParticipantId, match.tournament_id]
      );

      await conn.query(
        `INSERT INTO cricket_game_audit_logs (tournament_id, action, details_json)
         VALUES (?, 'MATCH_SIMULATED', ?)`,
        [match.tournament_id, JSON.stringify({ matchId, winnerParticipantId, winMargin })]
      );

      return {
        winnerParticipantId,
        winMargin,
        inn1Result,
        inn2Result,
      };
    });

    const completedState = await this.getMatchState(matchId);

    try {
      getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:match_completed', {
        matchId,
        winnerParticipantId: txResult.winnerParticipantId,
        winMargin: txResult.winMargin,
        summary: {
          innings1: { runs: txResult.inn1Result.totalRuns, wickets: txResult.inn1Result.totalWickets, overs: txResult.inn1Result.totalOvers },
          innings2: { runs: txResult.inn2Result.totalRuns, wickets: txResult.inn2Result.totalWickets, overs: txResult.inn2Result.totalOvers },
        },
      });
    } catch {}

    return completedState;
  }

  /**
   * Simulate a single 20-over innings with ball-by-ball resolution and commentary
   */
  private static async simulateInnings(params: {
    conn: any;
    matchId: number;
    inningsNumber: number;
    battingParticipantId: number;
    bowlingParticipantId: number;
    battingLineup: any[];
    bowlingPlan: any[];
    pitchType: string;
    target: number | null;
    rng: SeededRandom;
  }) {
    const { conn, matchId, inningsNumber, battingParticipantId, bowlingParticipantId, battingLineup, bowlingPlan, pitchType, target, rng } = params;

    // Check if innings record already exists
    let [existingInn] = await conn.query(
      'SELECT id FROM cricket_match_innings WHERE match_id = ? AND innings_number = ?',
      [matchId, inningsNumber]
    );

    let inningsId: number;
    if (existingInn.length > 0) {
      inningsId = existingInn[0].id;
      // Delete old deliveries & stats if re-running
      await conn.query('DELETE FROM cricket_match_deliveries WHERE innings_id = ?', [inningsId]);
      await conn.query('DELETE FROM cricket_match_player_stats WHERE innings_id = ?', [inningsId]);
    } else {
      const [innRes] = await conn.query(
        `INSERT INTO cricket_match_innings (
          match_id, innings_number, batting_participant_id, bowling_participant_id
        ) VALUES (?, ?, ?, ?)`,
        [matchId, inningsNumber, battingParticipantId, bowlingParticipantId]
      );
      inningsId = innRes.insertId;
    }

    // Initialize Batting Scorecard Tracker
    const batterStats: Record<number, { runs: number; balls: number; fours: number; sixes: number; isOut: boolean; dismissal: string }> = {};
    for (const b of battingLineup) {
      batterStats[b.player_id] = { runs: 0, balls: 0, fours: 0, sixes: 0, isOut: false, dismissal: 'not out' };
    }

    // Initialize Bowling Scorecard Tracker
    const bowlerStats: Record<number, { balls: number; maidens: number; runs: number; wickets: number }> = {};
    for (const bp of bowlingPlan) {
      bowlerStats[bp.bowler_player_id] = { balls: 0, maidens: 0, runs: 0, wickets: 0 };
    }

    // Batting state
    let strikerIdx = 0; // Opener 1
    let nonStrikerIdx = 1; // Opener 2
    let nextBatterIdx = 2; // Position 3
    let totalRuns = 0;
    let totalWickets = 0;
    let totalLegalBalls = 0;
    let extrasWides = 0;
    let extrasNoBalls = 0;
    let isChased = false;

    // Pitch modifier
    let pitchBatMod = 1.0;
    let pitchWktMod = 1.0;
    if (pitchType === 'BATTING_PARADISE') { pitchBatMod = 1.25; pitchWktMod = 0.8; }
    else if (pitchType === 'BOWLING_GREEN') { pitchBatMod = 0.85; pitchWktMod = 1.35; }
    else if (pitchType === 'SPIN_FRIENDLY') { pitchBatMod = 0.90; pitchWktMod = 1.25; }

    // Sort bowling plan over 1 to 20
    const sortedPlan = [...bowlingPlan].sort((a, b) => a.over_number - b.over_number);

    // Ball-by-ball loop for 20 overs
    for (let overIdx = 0; overIdx < 20; overIdx++) {
      if (totalWickets >= 10 || isChased) break;

      const bowlerPlanItem = sortedPlan[overIdx] || sortedPlan[0];
      const bowlerPlayerId = bowlerPlanItem.bowler_player_id;
      const bowlerData = bowlerPlanItem.bowler || { bowling_skill: 80 };

      let ballsInOver = 0;
      let runsInOver = 0;

      while (ballsInOver < 6 && totalWickets < 10 && !isChased) {
        const striker = battingLineup[strikerIdx];
        const nonStriker = battingLineup[nonStrikerIdx];
        const strikerData = striker?.player || { batting_skill: 80 };

        // Form rating modifier (default 7.5)
        const batterForm = strikerData.form?.recent_form_rating || 7.5;
        const bowlerForm = bowlerData.form?.recent_form_rating || 7.5;

        // Death overs pressure (overs 16-20)
        const isDeathOvers = overIdx >= 16;
        const aggressionFactor = isDeathOvers ? 1.3 : 1.0;

        // Delivery outcome probability calculation
        const roll = rng.next();
        let runsBatter = 0;
        let runsExtras = 0;
        let extraType: 'NONE' | 'WIDE' | 'NO_BALL' = 'NONE';
        let isWicket = false;
        let dismissalType: string | null = null;
        let commentary = '';

        // Skill contest
        const batSkill = (strikerData.batting_skill * 0.7 + batterForm * 3) * pitchBatMod * aggressionFactor;
        const bowlSkill = (bowlerData.bowling_skill * 0.7 + bowlerForm * 3) * pitchWktMod;
        const skillDiff = batSkill - bowlSkill;

        // Wicket Probability (approx 5-8% per delivery, higher if bowling skill dominates)
        const wktThreshold = Math.min(0.12, Math.max(0.03, (0.055 - skillDiff * 0.001) * pitchWktMod));
        // Extras Probability (approx 3%)
        const wideThreshold = wktThreshold + 0.025;
        const noBallThreshold = wideThreshold + 0.01;

        if (roll < wktThreshold) {
          // WICKET!
          isWicket = true;
          totalWickets++;
          totalLegalBalls++;
          ballsInOver++;

          const dismissalRoll = rng.next();
          if (dismissalRoll < 0.35) dismissalType = 'BOWLED';
          else if (dismissalRoll < 0.75) dismissalType = 'CAUGHT';
          else if (dismissalRoll < 0.90) dismissalType = 'LBW';
          else dismissalType = 'RUN_OUT';

          commentary = `OUT! ${strikerData.short_name || 'Batter'} is ${dismissalType.toLowerCase()}! ${bowlerData.short_name || 'Bowler'} strikes with a masterclass delivery!`;

          batterStats[striker.player_id].balls++;
          batterStats[striker.player_id].isOut = true;
          batterStats[striker.player_id].dismissal = `${dismissalType} b ${bowlerData.short_name || 'Bowler'}`;

          bowlerStats[bowlerPlayerId].balls++;
          if (dismissalType !== 'RUN_OUT') {
            bowlerStats[bowlerPlayerId].wickets++;
          }

          // Next batter comes in
          if (nextBatterIdx < battingLineup.length) {
            strikerIdx = nextBatterIdx++;
          }
        } else if (roll < wideThreshold) {
          // WIDE (+1 run, ball does NOT count)
          extraType = 'WIDE';
          runsExtras = 1;
          extrasWides++;
          totalRuns += 1;
          runsInOver += 1;
          bowlerStats[bowlerPlayerId].runs += 1;
          commentary = `Wide ball by ${bowlerData.short_name || 'Bowler'}, sliding down leg side. Extra run conceded.`;
        } else if (roll < noBallThreshold) {
          // NO BALL (+1 run, free hit next, ball does NOT count)
          extraType = 'NO_BALL';
          runsExtras = 1;
          extrasNoBalls++;
          totalRuns += 1;
          runsInOver += 1;
          bowlerStats[bowlerPlayerId].runs += 1;
          commentary = `No ball! ${bowlerData.short_name || 'Bowler'} oversteps the popping crease. Free hit upcoming!`;
        } else {
          // LEGAL RUNS CONTEST
          totalLegalBalls++;
          ballsInOver++;
          bowlerStats[bowlerPlayerId].balls++;
          batterStats[striker.player_id].balls++;

          const runRoll = rng.next();
          if (runRoll < 0.38) {
            runsBatter = 0; // Dot ball
            commentary = `Good length delivery by ${bowlerData.short_name || 'Bowler'}, defended solidly to the fielder. No run.`;
          } else if (runRoll < 0.68) {
            runsBatter = 1; // Single
            commentary = `Pushed softly into the gap through covers for a quick single.`;
          } else if (runRoll < 0.80) {
            runsBatter = 2; // Double
            commentary = `Clipped off the pads towards deep square leg, good running between the wickets for a brace.`;
          } else if (runRoll < 0.82) {
            runsBatter = 3; // Triple
            commentary = `Driven through deep extra cover, batters push hard and complete three runs!`;
          } else if (runRoll < 0.94) {
            runsBatter = 4; // Boundary FOUR!
            batterStats[striker.player_id].fours++;
            commentary = `FOUR! Cracking shot through point! Pierces the infield and races away to the boundary fence!`;
          } else {
            runsBatter = 6; // Maximum SIX!
            batterStats[striker.player_id].sixes++;
            commentary = `SIX! Dispatched deep into the stands! What tremendous power and timing from ${strikerData.short_name || 'Batter'}!`;
          }

          totalRuns += runsBatter;
          runsInOver += runsBatter;
          batterStats[striker.player_id].runs += runsBatter;
          bowlerStats[bowlerPlayerId].runs += runsBatter;

          // Strike rotation on odd runs
          if (runsBatter % 2 !== 0) {
            const temp = strikerIdx;
            strikerIdx = nonStrikerIdx;
            nonStrikerIdx = temp;
          }
        }

        // Insert ball-by-ball delivery record
        await conn.query(
          `INSERT INTO cricket_match_deliveries (
            match_id, innings_id, over_number, ball_in_over, legal_ball_number,
            bowler_player_id, striker_player_id, non_striker_player_id,
            runs_batter, runs_extras, extra_type, is_wicket, dismissal_type,
            dismissed_player_id, commentary, score_after, wickets_after
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            matchId,
            inningsId,
            overIdx + 1,
            ballsInOver,
            totalLegalBalls,
            bowlerPlayerId,
            striker.player_id,
            nonStriker.player_id,
            runsBatter,
            runsExtras,
            extraType,
            isWicket,
            dismissalType,
            isWicket ? striker.player_id : null,
            commentary,
            totalRuns,
            totalWickets,
          ]
        );

        // Target reached check in chase
        if (target !== null && totalRuns >= target) {
          isChased = true;
          break;
        }
      }

      // Check maiden over
      if (runsInOver === 0 && ballsInOver === 6) {
        bowlerStats[bowlerPlayerId].maidens++;
      }

      // End of over: switch strike
      const temp = strikerIdx;
      strikerIdx = nonStrikerIdx;
      nonStrikerIdx = temp;
    }

    const completedOvers = Number((Math.floor(totalLegalBalls / 6) + (totalLegalBalls % 6) / 10).toFixed(1));

    // Update Innings record
    await conn.query(
      `UPDATE cricket_match_innings
       SET total_runs = ?,
           total_wickets = ?,
           total_legal_balls = ?,
           total_overs = ?,
           extras_wides = ?,
           extras_noballs = ?,
           is_completed = TRUE
       WHERE id = ?`,
      [totalRuns, totalWickets, totalLegalBalls, completedOvers, extrasWides, extrasNoBalls, inningsId]
    );

    // Save Batting & Bowling player stats
    for (const b of battingLineup) {
      const bStat = batterStats[b.player_id];
      const sr = bStat.balls > 0 ? Number(((bStat.runs / bStat.balls) * 100).toFixed(2)) : 0.0;
      await conn.query(
        `INSERT INTO cricket_match_player_stats (
          match_id, innings_id, player_id, participant_id,
          runs_scored, balls_faced, fours, sixes, strike_rate, is_out, dismissal_desc
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          matchId,
          inningsId,
          b.player_id,
          battingParticipantId,
          bStat.runs,
          bStat.balls,
          bStat.fours,
          bStat.sixes,
          sr,
          bStat.isOut,
          bStat.dismissal,
        ]
      );
    }

    // Save Bowling stats
    for (const bowlerIdStr of Object.keys(bowlerStats)) {
      const bId = Number(bowlerIdStr);
      const bStat = bowlerStats[bId];
      if (bStat.balls > 0) {
        const oversBowled = Number((Math.floor(bStat.balls / 6) + (bStat.balls % 6) / 10).toFixed(1));
        const econ = bStat.balls > 0 ? Number(((bStat.runs / bStat.balls) * 6).toFixed(2)) : 0.0;

        await conn.query(
          `UPDATE cricket_match_player_stats
           SET overs_bowled = ?,
               maidens = ?,
               runs_conceded = ?,
               wickets_taken = ?,
               economy_rate = ?
           WHERE match_id = ? AND player_id = ?`,
          [oversBowled, bStat.maidens, bStat.runs, bStat.wickets, econ, matchId, bId]
        );
      }
    }

    return {
      inningsId,
      totalRuns,
      totalWickets,
      totalLegalBalls,
      totalOvers: completedOvers,
      isChased,
    };
  }

  /**
   * Update Tournament Standings and Leaderboard
   */
  private static async updateStandings(
    conn: any,
    tournamentId: number,
    homeId: number,
    awayId: number,
    winnerId: number | null,
    inn1: any,
    inn2: any
  ) {
    const isTie = winnerId === null;

    // Helper to calculate NRR
    const updateTeam = async (partId: number, isWinner: boolean, runsFor: number, oversFor: number, runsAgainst: number, oversAgainst: number) => {
      const [existing] = await conn.query(
        'SELECT * FROM cricket_tournament_standings WHERE tournament_id = ? AND participant_id = ?',
        [tournamentId, partId]
      );

      const played = (existing[0]?.matches_played || 0) + 1;
      const won = (existing[0]?.matches_won || 0) + (isWinner ? 1 : 0);
      const lost = (existing[0]?.matches_lost || 0) + (!isWinner && !isTie ? 1 : 0);
      const tied = (existing[0]?.matches_tied || 0) + (isTie ? 1 : 0);
      const points = (existing[0]?.points || 0) + (isWinner ? 2 : isTie ? 1 : 0);

      // Simple NRR
      const forRate = oversFor > 0 ? runsFor / oversFor : 0;
      const againstRate = oversAgainst > 0 ? runsAgainst / oversAgainst : 0;
      const nrr = Number((forRate - againstRate).toFixed(3));

      const trophy = won >= 1 ? '🏆 Champion Warrior' : null;

      await conn.query(
        `INSERT INTO cricket_tournament_standings (
          tournament_id, participant_id, matches_played, matches_won, matches_lost,
          matches_tied, points, net_run_rate, virtual_trophy, rank
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE
          matches_played = VALUES(matches_played),
          matches_won = VALUES(matches_won),
          matches_lost = VALUES(matches_lost),
          matches_tied = VALUES(matches_tied),
          points = VALUES(points),
          net_run_rate = VALUES(net_run_rate),
          virtual_trophy = VALUES(virtual_trophy)`,
        [tournamentId, partId, played, won, lost, tied, points, nrr, trophy]
      );
    };

    await updateTeam(homeId, winnerId === homeId, inn1.totalRuns, inn1.totalOvers || 20, inn2.totalRuns, inn2.totalOvers || 20);
    await updateTeam(awayId, winnerId === awayId, inn2.totalRuns, inn2.totalOvers || 20, inn1.totalRuns, inn1.totalOvers || 20);
  }

  /**
   * Get complete authoritative state of a match (scorecard, deliveries, fall of wickets)
   */
  static async getMatchState(matchId: number) {
    const match = await CricketRepository.getMatchById(matchId);
    if (!match) throw ApiError.notFound('Match not found');

    const innings = await CricketRepository.getMatchInnings(matchId);
    const deliveries = await CricketRepository.getMatchDeliveries(matchId, undefined, 250);
    const playerStats = await CricketRepository.getMatchPlayerStats(matchId);

    return {
      match,
      innings,
      deliveries,
      playerStats,
    };
  }
}
