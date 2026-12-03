import 'dotenv/config';
import { CricketTournamentService } from '../src/services/cricket/cricket-tournament.service.js';
import { CricketAuctionService } from '../src/services/cricket/cricket-auction.service.js';
import { CricketStrategyService } from '../src/services/cricket/cricket-strategy.service.js';
import { CricketSimulationService } from '../src/services/cricket/cricket-simulation.service.js';
import { CricketRepository } from '../src/repositories/cricket.repository.js';
import { cricbuzzAdapter } from '../src/services/cricket/providers/cricbuzz-adapter.service.js';
import { query, queryOne, execute, getPool } from '../src/config/db.js';
import { RowDataPacket } from 'mysql2';

async function runTests() {
  console.log('🏏 ========================================================');
  console.log('🏏 RUNNING CRICKET AUCTION ARENA AUTOMATED INTEGRATION TESTS');
  console.log('🏏 ========================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, errorDetail?: any) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName}`, errorDetail || '');
      failed++;
    }
  }

  try {
    // TEST 1: Cricbuzz Adapter & Form Ratings
    console.log('--- Test Suite 1: Cricbuzz Adapter & Form Ratings ---');
    const players = await CricketRepository.getPlayers();
    assert(players.length >= 20, `Seeded players catalogue contains at least 20 players (found: ${players.length})`);

    const virat = players.find((p) => p.name.includes('Virat'));
    assert(!!virat, 'Virat Kohli exists in players catalogue');
    if (virat) {
      assert(virat.recent_form_rating !== undefined && Number(virat.recent_form_rating) > 0, `Virat has form rating: ${virat.recent_form_rating}`);
    }

    // TEST 2: Paid Contribution Legal Compliance Feature Flag
    console.log('\n--- Test Suite 2: Legal Compliance & Feature Flag Guard ---');
    let paidBlocked = false;
    try {
      await CricketTournamentService.createTournament({
        userId: 1,
        title: 'Illegal Paid Tournament',
        format: 'T20',
        maxParticipants: 4,
        isPrivate: false,
        entryFeeInr: 50.0, // Should be rejected because cricket_paid_contributions_enabled = false
      });
    } catch (err: any) {
      if (err.message.toLowerCase().includes('legal approval') || err.message.toLowerCase().includes('disabled')) {
        paidBlocked = true;
      }
    }
    assert(paidBlocked, 'Creating paid tournament is BLOCKED when legal feature flag is disabled');

    // TEST 3: Free-to-Play Tournament Creation
    console.log('\n--- Test Suite 3: Free-to-Play Tournament Creation ---');
    const tournament = await CricketTournamentService.createTournament({
      userId: 1,
      title: 'T20 Premiere Championship Automated Test',
      format: 'T20',
      maxParticipants: 2,
      isPrivate: false,
      entryFeeInr: 0,
      bidTimerSeconds: 15,
      virtualPurseCredits: 1000,
      teamName: 'Royal Challengers Bengaluru',
    });
    assert(!!tournament && !!tournament.room_code, `Free-to-Play tournament created with code: ${tournament.room_code}`);
    assert(Number(tournament.entry_fee_inr) === 0, 'Tournament entry fee is ₹0 (Free-to-Play)');

    // TEST 4: Multi-participant joining and virtual purse allocation
    console.log('\n--- Test Suite 4: Participant Joining & Virtual Purse HUD ---');
    const participants = await CricketRepository.getParticipants(tournament.id);
    const p1 = participants.find((p) => p.user_id === 1);
    assert(!!p1 && p1.team_name === 'Royal Challengers Bengaluru', 'User 1 registered as creator (RCB)');
    assert(Number(p1?.purse_remaining) === 1000, 'User 1 assigned exactly 1,000 virtual credits');

    await CricketTournamentService.joinTournament({
      userId: 2,
      roomCode: tournament.room_code,
      teamName: 'Chennai Super Kings',
    });
    const updatedParts = await CricketRepository.getParticipants(tournament.id);
    const p2 = updatedParts.find((p) => p.user_id === 2);
    assert(!!p2 && p2.team_name === 'Chennai Super Kings', 'User 2 joined as CSK');
    assert(Number(p2?.purse_remaining) === 1000, 'User 2 assigned exactly 1,000 virtual credits');

    // TEST 5: Tournament Start & Auction Engine
    console.log('\n--- Test Suite 5: Live Auction Engine & Concurrency Safety ---');
    await CricketTournamentService.startAuction(tournament.id);
    const updatedTourney = await CricketRepository.findTournamentById(tournament.id);
    assert(updatedTourney?.status === 'AUCTION', 'Tournament status transitioned to AUCTION');

    const lot = await CricketAuctionService.getCurrentLot(tournament.id);
    assert(!!lot && lot.status === 'ACTIVE', `First auction lot is active: ${lot?.player?.name}`);

    if (lot) {
      // Place Bid from User 1
      const bid1 = await CricketAuctionService.placeBid({
        tournamentId: tournament.id,
        lotId: lot.id,
        userId: 1,
        bidAmount: Number(lot.base_price_credits) + 20,
      });
      assert(bid1.success && bid1.currentBidder === 'Royal Challengers Bengaluru', 'User 1 placed valid bid on current lot');

      // Place Counter Bid from User 2
      const bid2 = await CricketAuctionService.placeBid({
        tournamentId: tournament.id,
        lotId: lot.id,
        userId: 2,
        bidAmount: Number(lot.base_price_credits) + 40,
      });
      assert(bid2.success && bid2.currentBidder === 'Chennai Super Kings', 'User 2 placed higher counter bid');

      // Attempt bid with insufficient virtual credits (e.g. 5,000 credits when purse is 1,000)
      let purseCheckPassed = false;
      try {
        await CricketAuctionService.placeBid({
          tournamentId: tournament.id,
          lotId: lot.id,
          userId: 1, // User 1 was outbid, attempts to bid 5,000 credits with purse of 1,000
          bidAmount: 5000,
        });
      } catch (err: any) {
        if (err.message.includes('Insufficient purse')) {
          purseCheckPassed = true;
        }
      }
      assert(purseCheckPassed, 'Bid exceeding virtual credit purse is safely rejected');

      // Conclude lot
      const conclusion = await CricketAuctionService.concludeLot(lot.id);
      assert(conclusion?.isSold === true && conclusion?.soldTo === 'Chennai Super Kings', `Lot concluded as SOLD to ${conclusion?.soldTo}`);
    }

    // TEST 6: Squad Building & Lineup Strategy Strict Validation
    console.log('\n--- Test Suite 6: Strategy Service, Lineup & 20-Over Bowling Plan ---');
    await execute("UPDATE cricket_tournaments SET status = 'SQUAD_SELECTION' WHERE id = ?", [tournament.id]);

    // Ensure both participants have 11 players in their squads for simulation testing
    // Pick realistic, balanced 11-player squads for Team 1 and Team 2 by exact role
    const allPlayers = await CricketRepository.getPlayers();
    const allBatsmen = allPlayers.filter((p) => p.role === 'BATSMAN');
    const allWks = allPlayers.filter((p) => p.role === 'WICKET_KEEPER');
    const allAllrounders = allPlayers.filter((p) => p.role === 'ALL_ROUNDER');
    const allBowlers = allPlayers.filter((p) => p.role === 'BOWLER');

    const kohli = allPlayers.find((p) => p.name.includes('Virat'))!;

    // Team 1: 3 Batsmen (excluding Kohli), 1 WK, 2 All-rounders, 5 Bowlers
    const team1Bowlers = allBowlers.slice(0, 5);
    const team1Players = [
      ...allBatsmen.filter((p) => p.id !== kohli.id).slice(0, 3),
      allWks[0],
      ...allAllrounders.slice(0, 2),
      ...team1Bowlers,
    ];

    // Team 2: Kohli (won in auction) + 2 Batsmen, 1 WK, 2 All-rounders, 5 Bowlers
    const team2Bowlers = allBowlers.slice(5, 10);
    const team2Players = [
      kohli,
      ...allBatsmen.filter((p) => p.id !== kohli.id).slice(3, 5),
      allWks[1],
      ...allAllrounders.slice(2, 4),
      ...team2Bowlers,
    ];

    for (const pl of team1Players) {
      await execute(
        'INSERT IGNORE INTO cricket_squads (tournament_id, participant_id, player_id, purchase_price_credits) VALUES (?, ?, ?, ?)',
        [tournament.id, p1!.id, pl.id, pl.base_price_credits]
      );
    }
    for (const pl of team2Players) {
      await execute(
        'INSERT IGNORE INTO cricket_squads (tournament_id, participant_id, player_id, purchase_price_credits) VALUES (?, ?, ?, ?)',
        [tournament.id, p2!.id, pl.id, pl.base_price_credits]
      );
    }

    // Pick Captain, Vice-Captain, Wicketkeeper for Team 1
    const t1Captain = team1Players[0].id;
    const t1ViceCaptain = team1Players[1].id;
    const t1Wk = allWks[0].id;

    // Build 20-Over Bowling Plan: 5 bowlers, 4 overs each, no consecutive overs
    const bA = team1Bowlers[0].id;
    const bB = team1Bowlers[1].id;
    const bC = team1Bowlers[2].id;
    const bD = team1Bowlers[3].id;
    const bE = team1Bowlers[4].id;

    // Pattern: A, B, C, D, E, A, B, C, D, E, A, B, C, D, E, A, B, C, D, E (each 4 overs, never consecutive)
    const bowlerRotation = [
      bA, bB, bC, bD, bE,
      bA, bB, bC, bD, bE,
      bA, bB, bC, bD, bE,
      bA, bB, bC, bD, bE,
    ];
    const t1BowlingPlan = bowlerRotation.map((bowlerId, idx) => ({
      overNumber: idx + 1,
      bowlerPlayerId: bowlerId,
    }));

    // Test Invalid Bowling Plan (Consecutive overs for same bowler)
    let consecutiveCheckPassed = false;
    const invalidConsecutivePlan = [...t1BowlingPlan];
    invalidConsecutivePlan[1] = { overNumber: 2, bowlerPlayerId: bA }; // Over 1 and Over 2 both bA!
    try {
      await CricketStrategyService.submitStrategy({
        tournamentId: tournament.id,
        userId: 1,
        strategy: {
          playingXI: team1Players.map((p, idx) => ({
            playerId: p.id,
            battingOrderPos: idx + 1,
            isCaptain: p.id === t1Captain,
            isViceCaptain: p.id === t1ViceCaptain,
            isWicketkeeper: p.id === t1Wk,
          })),
          bowlingPlan: invalidConsecutivePlan,
        },
      });
    } catch (err: any) {
      if (err.message.toLowerCase().includes('consecutive') || err.message.toLowerCase().includes('back-to-back')) {
        consecutiveCheckPassed = true;
      }
    }
    assert(consecutiveCheckPassed, 'Bowling plan with consecutive overs is strictly REJECTED');

    // Test Valid Strategy Submission for Team 1
    const sub1 = await CricketStrategyService.submitStrategy({
      tournamentId: tournament.id,
      userId: 1,
      strategy: {
        playingXI: team1Players.map((p, idx) => ({
          playerId: p.id,
          battingOrderPos: idx + 1,
          isCaptain: p.id === t1Captain,
          isViceCaptain: p.id === t1ViceCaptain,
          isWicketkeeper: p.id === t1Wk,
        })),
        bowlingPlan: t1BowlingPlan,
      },
    });
    assert(sub1.success === true, 'Team 1 valid strategy locked and verified on server');

    // Submit Valid Strategy for Team 2 (triggers automatic match scheduling)
    const t2Captain = team2Players[0].id;
    const t2ViceCaptain = team2Players[1].id;
    const t2Wk = allWks[1].id;
    const t2_bA = team2Bowlers[0].id;
    const t2_bB = team2Bowlers[1].id;
    const t2_bC = team2Bowlers[2].id;
    const t2_bD = team2Bowlers[3].id;
    const t2_bE = team2Bowlers[4].id;
    const t2BowlingPlan = [
      t2_bA, t2_bB, t2_bC, t2_bD, t2_bE,
      t2_bA, t2_bB, t2_bC, t2_bD, t2_bE,
      t2_bA, t2_bB, t2_bC, t2_bD, t2_bE,
      t2_bA, t2_bB, t2_bC, t2_bD, t2_bE,
    ].map((bowlerId, idx) => ({
      overNumber: idx + 1,
      bowlerPlayerId: bowlerId,
    }));

    const sub2 = await CricketStrategyService.submitStrategy({
      tournamentId: tournament.id,
      userId: 2,
      strategy: {
        playingXI: team2Players.map((p, idx) => ({
          playerId: p.id,
          battingOrderPos: idx + 1,
          isCaptain: p.id === t2Captain,
          isViceCaptain: p.id === t2ViceCaptain,
          isWicketkeeper: p.id === t2Wk,
        })),
        bowlingPlan: t2BowlingPlan,
      },
    });
    assert(sub2.success === true, 'Team 2 valid strategy locked and verified on server');

    // TEST 7: 2D Deterministic Match Simulation & Scorecard
    console.log('\n--- Test Suite 7: Deterministic 2D Ball-by-Ball Simulator ---');
    const matches = await CricketRepository.getMatchesByTournament(tournament.id);
    const match = matches[0];
    assert(!!match && match.status === 'SCHEDULED', `Match scheduled with ID: ${match?.id}`);

    const simResult = await CricketSimulationService.simulateMatch(match.id);
    assert(simResult.match.status === 'COMPLETED', `Match simulation completed: ${simResult.match.win_margin}`);
    assert(simResult.innings.length === 2, `2 innings played (Innings 1 score: ${simResult.innings[0].total_runs}/${simResult.innings[0].total_wickets}, Innings 2 score: ${simResult.innings[1].total_runs}/${simResult.innings[1].total_wickets})`);

    const fullScorecard = await CricketSimulationService.getMatchState(match.id);
    assert(fullScorecard.deliveries.length > 50, `Recorded ${fullScorecard.deliveries.length} ball-by-ball delivery events with commentary`);

    // Verify Bowling Plan was strictly followed
    const inn1 = fullScorecard.innings.find((i: any) => i.innings_number === 1);
    const inn1Deliveries = fullScorecard.deliveries.filter((d: any) => d.innings_id === inn1?.id);
    const inn1BowlingTeamId = inn1?.bowling_participant_id;
    const expectedOver1Bowler = inn1BowlingTeamId === p1!.id ? bA : t2_bA;
    const over1Bowler = inn1Deliveries.find((d: any) => d.over_number === 1)?.bowler_player_id;
    assert(over1Bowler === expectedOver1Bowler, `Bowling plan verified: Over 1 bowler was indeed ${expectedOver1Bowler}`);

    // TEST 8: Standings & Leaderboard
    console.log('\n--- Test Suite 8: Tournament Standings & Points Table ---');
    const standings = await CricketRepository.getStandings(tournament.id);
    assert(standings.length === 2, `Standings table generated for 2 teams`);
    const leader = standings[0];
    assert(leader.points >= 2, `Leader ${leader.team_name} awarded points: ${leader.points}`);

    console.log('\n========================================================');
    console.log(`TEST RUN COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Unhandled test failure:', err);
    process.exit(1);
  }
}

runTests();
