import { randomUUID } from 'crypto';
import { withTransaction, query, execute } from '../config/db.js';
import { BattleRepository } from '../repositories/battle.repository.js';
import { MarketService } from './market.service.js';
import { ApiError } from '../utils/api-error.js';
import { RowDataPacket } from 'mysql2';
import { getIO } from '../socket.js';

export class BattleService {
  /**
   * Create a new trading battle room
   */
  static async createBattle(params: {
    userId: number;
    title: string;
    mode: '1v1' | '2v2' | '4v4';
    entryFee: number;
    marketType?: 'ALL' | 'STOCKS' | 'CRYPTO';
    durationMinutes?: number;
  }) {
    const entryFee = Number(params.entryFee);
    if (isNaN(entryFee) || entryFee <= 0) {
      throw ApiError.badRequest('Valid entry fee is required');
    }

    const duration = params.durationMinutes || 5;
    const maxPlayers = params.mode === '1v1' ? 2 : params.mode === '2v2' ? 4 : 8;
    const totalStakes = entryFee * maxPlayers;
    // 5% platform fee, 95% prize pool for the winning team / player
    const prizePool = Number((totalStakes * 0.95).toFixed(2));

    const roomCode = 'BAT-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const battleUuid = randomUUID();

    return await withTransaction(async (conn) => {
      // 1. Verify user wallet balance and lock funds
      const [balRows] = await conn.query<RowDataPacket[]>(
        `SELECT available_balance FROM user_balances WHERE user_id = ? FOR UPDATE`,
        [params.userId]
      );
      const balance = Number(balRows[0]?.available_balance || 0);
      if (balance < entryFee) {
        throw ApiError.badRequest(
          `Insufficient wallet balance. You have ₹${balance.toFixed(2)}, but entry fee is ₹${entryFee.toFixed(2)}.`
        );
      }

      // Deduct entry fee
      await conn.query(
        `UPDATE user_balances
         SET available_balance = available_balance - ?
         WHERE user_id = ?`,
        [entryFee, params.userId]
      );

      // Ledger entry
      await conn.query(
        `INSERT INTO financial_ledger (
          uuid, transaction_number, user_id, entry_type, category, amount, balance_after, description
        ) VALUES (?, ?, ?, 'BATTLE_ENTRY_FEE', 'AVAILABLE', ?, ?, ?)`,
        [
          randomUUID(),
          'TX-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          params.userId,
          entryFee,
          balance - entryFee,
          `Entry fee for Trading Battle [${roomCode}] (${params.mode})`,
        ]
      );

      // 2. Insert battle record
      const [battleRes] = await conn.query<any>(
        `INSERT INTO trading_battles (
          uuid, room_code, title, mode, entry_fee, prize_pool, market_type,
          duration_minutes, status, created_by_user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'WAITING', ?)`,
        [
          battleUuid,
          roomCode,
          params.title || `${params.mode} Trading Clash`,
          params.mode,
          entryFee,
          prizePool,
          params.marketType || 'ALL',
          duration,
          params.userId,
        ]
      );
      const battleId = battleRes.insertId;

      // 3. Creator automatically joins Team A slot 1
      await conn.query(
        `INSERT INTO battle_participants (
          battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready
        ) VALUES (?, ?, 'TEAM_A', 1, 100000.00, 100000.00, FALSE)`,
        [battleId, params.userId]
      );

      return {
        battleId,
        roomCode,
        mode: params.mode,
        entryFee,
        prizePool,
      };
    });
  }

  /**
   * Join an existing battle
   */
  static async joinBattle(params: {
    battleIdOrCode: string | number;
    userId: number;
    teamPreference?: 'TEAM_A' | 'TEAM_B';
  }) {
    const battle =
      typeof params.battleIdOrCode === 'number' || /^\d+$/.test(String(params.battleIdOrCode))
        ? await BattleRepository.findById(Number(params.battleIdOrCode))
        : await BattleRepository.findByRoomCode(String(params.battleIdOrCode));

    if (!battle) throw ApiError.notFound('Battle not found');
    if (battle.status !== 'WAITING') {
      throw ApiError.badRequest('This battle is already active or concluded.');
    }

    const participants = await BattleRepository.getParticipants(battle.id);
    if (participants.some((p) => p.user_id === params.userId)) {
      return { message: 'Already joined', battleId: battle.id, roomCode: battle.room_code };
    }

    const maxPerTeam = battle.mode === '1v1' ? 1 : battle.mode === '2v2' ? 2 : 4;
    const teamAPlayers = participants.filter((p) => p.team === 'TEAM_A');
    const teamBPlayers = participants.filter((p) => p.team === 'TEAM_B');

    let assignedTeam: 'TEAM_A' | 'TEAM_B';
    let slotNumber: number;

    if (params.teamPreference === 'TEAM_B' && teamBPlayers.length < maxPerTeam) {
      assignedTeam = 'TEAM_B';
      slotNumber = teamBPlayers.length + 1;
    } else if (teamAPlayers.length < maxPerTeam) {
      assignedTeam = 'TEAM_A';
      slotNumber = teamAPlayers.length + 1;
    } else if (teamBPlayers.length < maxPerTeam) {
      assignedTeam = 'TEAM_B';
      slotNumber = teamBPlayers.length + 1;
    } else {
      throw ApiError.badRequest('Battle room is full.');
    }

    const entryFee = Number(battle.entry_fee);

    return await withTransaction(async (conn) => {
      // Check wallet
      const [balRows] = await conn.query<RowDataPacket[]>(
        `SELECT available_balance FROM user_balances WHERE user_id = ? FOR UPDATE`,
        [params.userId]
      );
      const balance = Number(balRows[0]?.available_balance || 0);
      if (balance < entryFee) {
        throw ApiError.badRequest(
          `Insufficient balance. You need ₹${entryFee.toFixed(2)} to join this battle.`
        );
      }

      // Deduct entry fee
      await conn.query(
        `UPDATE user_balances SET available_balance = available_balance - ? WHERE user_id = ?`,
        [entryFee, params.userId]
      );

      // Ledger entry
      await conn.query(
        `INSERT INTO financial_ledger (
          uuid, transaction_number, user_id, entry_type, category, amount, balance_after, description
        ) VALUES (?, ?, ?, 'BATTLE_ENTRY_FEE', 'AVAILABLE', ?, ?, ?)`,
        [
          randomUUID(),
          'TX-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          params.userId,
          entryFee,
          balance - entryFee,
          `Entry fee for Trading Battle [${battle.room_code}] (${battle.mode})`,
        ]
      );

      // Join participant
      await conn.query(
        `INSERT INTO battle_participants (
          battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready
        ) VALUES (?, ?, ?, ?, 100000.00, 100000.00, FALSE)`,
        [battle.id, params.userId, assignedTeam, slotNumber]
      );

      return {
        battleId: battle.id,
        roomCode: battle.room_code,
        team: assignedTeam,
        slotNumber,
      };
    });
  }

  /**
   * Pick and allocate virtual trading portfolio for the battle
   */
  static async submitPortfolio(params: {
    battleId: number;
    userId: number;
    picks: Array<{
      symbol: string;
      percentage: number; // e.g. 20 for 20%
    }>;
  }) {
    const battle = await BattleRepository.findById(params.battleId);
    if (!battle) throw ApiError.notFound('Battle not found');

    const participant = await BattleRepository.getParticipant(battle.id, params.userId);
    if (!participant) throw ApiError.badRequest('You are not a participant in this battle');

    if (params.picks.length === 0) {
      throw ApiError.badRequest('Please select at least 1 stock or crypto');
    }

    // Validate percentage sum = 100%
    const totalPct = params.picks.reduce((sum, p) => sum + Number(p.percentage), 0);
    if (Math.abs(totalPct - 100) > 0.01) {
      throw ApiError.badRequest('Total portfolio allocation must equal 100%');
    }

    const VIRTUAL_CAPITAL = 100000.00;
    const portfolioItems = params.picks.map((pick) => {
      const asset = MarketService.getAsset(pick.symbol);
      const buyPrice = asset?.currentPrice || 100.0;
      const allocatedAmount = Number(((VIRTUAL_CAPITAL * pick.percentage) / 100).toFixed(2));
      const quantity = Number((allocatedAmount / buyPrice).toFixed(6));

      return {
        symbol: pick.symbol,
        name: asset?.name || pick.symbol,
        assetType: asset?.type || ('STOCK' as const),
        buyPrice,
        quantity,
        allocatedAmount,
      };
    });

    await BattleRepository.savePortfolioItems(battle.id, participant.id, params.userId, portfolioItems);
    await BattleRepository.setParticipantReady(battle.id, params.userId, true);

    // Auto-check if battle is ready to start
    await this.checkAndAutoStartBattle(battle.id);

    try {
      const liveState = await this.getLiveBattleState(battle.id);
      getIO()?.to(`battle:${battle.room_code}`).emit('battle:live_update', liveState);
    } catch {
      // Ignore broadcast error
    }

    return { success: true, message: 'Portfolio locked and ready!' };
  }

  /**
   * Check if all required players have joined and are ready, then start battle
   * CRITICAL RULE: Battle CANNOT start unless EVERY required player has selected stocks (picks.length > 0) AND locked portfolio (is_ready: true)!
   */
  static async checkAndAutoStartBattle(battleId: number) {
    const battle = await BattleRepository.findById(battleId);
    if (!battle || battle.status !== 'WAITING') return;

    const participants = await BattleRepository.getParticipants(battleId);
    const requiredPlayers = battle.mode === '1v1' ? 2 : battle.mode === '2v2' ? 4 : 8;

    if (participants.length !== requiredPlayers) {
      return; // Room not full yet
    }

    // Check that ALL participants have chosen their stocks (picks.length > 0) AND are ready!
    const allPicks = await BattleRepository.getPortfolio(battleId);
    const allHavePicksAndReady = participants.every((p) => {
      const userPicks = allPicks.filter((item) => item.participant_id === p.id);
      return p.is_ready && userPicks.length > 0;
    });

    if (!allHavePicksAndReady) {
      console.log(`[BattleService] Room ${battle.room_code} full, but waiting for all participants to select and lock stocks.`);
      return;
    }

    // All players have locked stocks! Start battle with exact duration!
    await BattleRepository.startBattle(battleId, battle.duration_minutes);
    console.log(`[BattleService] Battle ${battle.room_code} has STARTED! Exact duration: ${battle.duration_minutes} min.`);
    try {
      const liveState = await this.getLiveBattleState(battleId);
      getIO()?.to(`battle:${battle.room_code}`).emit('battle:live_update', liveState);
    } catch {
      // Ignore broadcast error
    }
  }

  /**
   * Calculate live scores, PnL, exact remaining time, and forfeit timers for all participants
   */
  static async getLiveBattleState(battleIdOrCode: string | number) {
    const battle =
      typeof battleIdOrCode === 'number' || /^\d+$/.test(String(battleIdOrCode))
        ? await BattleRepository.findById(Number(battleIdOrCode))
        : await BattleRepository.findByRoomCode(String(battleIdOrCode));

    if (!battle) throw ApiError.notFound('Battle not found');

    const participants = await BattleRepository.getParticipants(battle.id);
    const allPicks = await BattleRepository.getPortfolio(battle.id);

    // Recalculate live valuation for each participant
    const VIRTUAL_CAPITAL = 100000.00;
    const evaluatedParticipants = participants.map((p) => {
      const userPicks = allPicks.filter((item) => item.participant_id === p.id);
      let currentValuation = 0;

      const livePicks = userPicks.map((pick) => {
        const liveAsset = MarketService.getAsset(pick.symbol);
        const currentPrice = liveAsset?.currentPrice ?? Number(pick.buy_price);
        const currentValue = Number((pick.quantity * currentPrice).toFixed(2));
        const profit = Number((currentValue - Number(pick.allocated_amount)).toFixed(2));
        const profitPct = Number(((profit / Number(pick.allocated_amount)) * 100).toFixed(2));

        currentValuation += currentValue;

        return {
          ...pick,
          currentPrice,
          currentValue,
          profit,
          profitPct,
        };
      });

      // If user hasn't picked yet, default to capital
      if (livePicks.length === 0) currentValuation = VIRTUAL_CAPITAL;

      const totalProfit = Number((currentValuation - VIRTUAL_CAPITAL).toFixed(2));
      const totalProfitPct = Number(((totalProfit / VIRTUAL_CAPITAL) * 100).toFixed(2));

      return {
        ...p,
        currentCapital: currentValuation,
        profitAmount: totalProfit,
        profitPercentage: totalProfitPct,
        picks: livePicks,
      };
    });

    // Team aggregate profit %
    const teamAPlayers = evaluatedParticipants.filter((p) => p.team === 'TEAM_A');
    const teamBPlayers = evaluatedParticipants.filter((p) => p.team === 'TEAM_B');

    const teamAAvgProfitPct = teamAPlayers.length
      ? Number(
          (teamAPlayers.reduce((sum, p) => sum + p.profitPercentage, 0) / teamAPlayers.length).toFixed(2)
        )
      : 0;

    const teamBAvgProfitPct = teamBPlayers.length
      ? Number(
          (teamBPlayers.reduce((sum, p) => sum + p.profitPercentage, 0) / teamBPlayers.length).toFixed(2)
        )
      : 0;

    const now = Date.now();
    let secondsRemaining: number | null = null;
    let elapsedSeconds = 0;
    const totalDurationSeconds = (battle.duration_minutes || 5) * 60;

    // Check if battle timer has ended and auto-resolve
    let isFinished = battle.status === 'COMPLETED';
    if (battle.status === 'ACTIVE' && battle.ends_at) {
      const endsAtMs = new Date(battle.ends_at).getTime();
      const startedAtMs = battle.started_at ? new Date(battle.started_at).getTime() : endsAtMs - totalDurationSeconds * 1000;
      secondsRemaining = Math.min(
        totalDurationSeconds,
        Math.max(0, Math.floor((endsAtMs - now) / 1000))
      );
      elapsedSeconds = Math.min(
        totalDurationSeconds,
        Math.max(0, Math.floor((now - startedAtMs) / 1000))
      );

      if (secondsRemaining <= 0 && !isFinished) {
        await this.concludeBattle(battle.id, evaluatedParticipants, teamAAvgProfitPct, teamBAvgProfitPct, 'REGULAR');
        isFinished = true;
      }
    }

    // FORFEIT RULE CHECK (If WAITING and room is full, but one team locked stocks while opponent stalls)
    const requiredPlayers = battle.mode === '1v1' ? 2 : battle.mode === '2v2' ? 4 : 8;
    const isRoomFull = participants.length === requiredPlayers;
    let forfeitCountdown: number | null = null;
    let forfeitReadyTeam: 'TEAM_A' | 'TEAM_B' | null = null;

    if (battle.status === 'WAITING' && isRoomFull && !isFinished) {
      const teamAReady = teamAPlayers.length > 0 && teamAPlayers.every((p) => p.is_ready && (p.picks || []).length > 0);
      const teamBReady = teamBPlayers.length > 0 && teamBPlayers.every((p) => p.is_ready && (p.picks || []).length > 0);
      const FORFEIT_WINDOW_SECS = 60; // 60 seconds preparation deadline

      if (teamAReady && !teamBReady) {
        const teamAEarliestReady = Math.min(
          ...teamAPlayers.map((p) => new Date(p.ready_at || p.updated_at).getTime())
        );
        const elapsed = Math.max(0, Math.floor((now - teamAEarliestReady) / 1000));
        forfeitCountdown = Math.max(0, FORFEIT_WINDOW_SECS - elapsed);
        forfeitReadyTeam = 'TEAM_A';

        // Auto forfeit if countdown reached 0
        if (forfeitCountdown <= 0) {
          await this.concludeBattle(battle.id, evaluatedParticipants, 0, 0, 'FORFEIT', 'TEAM_A');
          isFinished = true;
        }
      } else if (teamBReady && !teamAReady) {
        const teamBEarliestReady = Math.min(
          ...teamBPlayers.map((p) => new Date(p.ready_at || p.updated_at).getTime())
        );
        const elapsed = Math.max(0, Math.floor((now - teamBEarliestReady) / 1000));
        forfeitCountdown = Math.max(0, FORFEIT_WINDOW_SECS - elapsed);
        forfeitReadyTeam = 'TEAM_B';

        // Auto forfeit if countdown reached 0
        if (forfeitCountdown <= 0) {
          await this.concludeBattle(battle.id, evaluatedParticipants, 0, 0, 'FORFEIT', 'TEAM_B');
          isFinished = true;
        }
      }
    }

    // Refresh battle row if finished during this call
    const currentBattle = isFinished ? (await BattleRepository.findById(battle.id)) || battle : battle;

    return {
      battle: {
        ...currentBattle,
        status: isFinished ? 'COMPLETED' : currentBattle.status,
        seconds_remaining: secondsRemaining,
        elapsed_seconds: elapsedSeconds,
        total_duration_seconds: totalDurationSeconds,
        forfeit_countdown: forfeitCountdown,
        forfeit_ready_team: forfeitReadyTeam,
      },
      teamA: {
        players: teamAPlayers,
        avgProfitPct: teamAAvgProfitPct,
      },
      teamB: {
        players: teamBPlayers,
        avgProfitPct: teamBAvgProfitPct,
      },
      participants: evaluatedParticipants,
    };
  }

  /**
   * Conclude battle and distribute prize pool to winning team/player
   */
  static async concludeBattle(
    battleId: number,
    participants: any[],
    teamAProfitPct: number,
    teamBProfitPct: number,
    winReason: 'REGULAR' | 'FORFEIT' = 'REGULAR',
    forcedWinnerTeam?: 'TEAM_A' | 'TEAM_B'
  ) {
    const battle = await BattleRepository.findById(battleId);
    if (!battle || battle.status === 'COMPLETED') return;

    let winnerTeam: 'TEAM_A' | 'TEAM_B' | 'DRAW';
    if (forcedWinnerTeam) {
      winnerTeam = forcedWinnerTeam;
    } else if (teamAProfitPct > teamBProfitPct) {
      winnerTeam = 'TEAM_A';
    } else if (teamBProfitPct > teamAProfitPct) {
      winnerTeam = 'TEAM_B';
    } else {
      winnerTeam = 'DRAW';
    }

    const winnerPlayers = participants.filter((p) =>
      winnerTeam === 'DRAW' ? true : p.team === winnerTeam
    );
    const winnerUserIds = winnerPlayers.map((p) => p.user_id);
    const prizePool = Number(battle.prize_pool);
    const perWinnerPayout = winnerPlayers.length ? Number((prizePool / winnerPlayers.length).toFixed(2)) : 0;

    await withTransaction(async (conn) => {
      // 1. Mark battle completed with win_reason
      await conn.query(
        `UPDATE trading_battles
         SET status = 'COMPLETED', winner_team = ?, winner_user_ids = ?, win_reason = ?
         WHERE id = ?`,
        [winnerTeam, JSON.stringify(winnerUserIds), winReason, battleId]
      );

      // 2. Disburse winnings to winners
      for (const winner of winnerPlayers) {
        await conn.query(
          `UPDATE user_balances
           SET available_balance = available_balance + ?,
               realized_earnings = realized_earnings + ?
           WHERE user_id = ?`,
          [perWinnerPayout, perWinnerPayout, winner.user_id]
        );

        const [bal] = await conn.query<RowDataPacket[]>(
          `SELECT available_balance FROM user_balances WHERE user_id = ?`,
          [winner.user_id]
        );

        const reasonText = winReason === 'FORFEIT' 
          ? `🏆 Prize Payout for Default Forfeit Win (Opponent failed to select stocks) in [${battle.room_code}]`
          : `🏆 Prize Payout for winning Trading Battle [${battle.room_code}] (${winnerTeam})`;

        await conn.query(
          `INSERT INTO financial_ledger (
            uuid, transaction_number, user_id, entry_type, category, amount, balance_after, description
          ) VALUES (?, ?, ?, 'BATTLE_WINNINGS_PAYOUT', 'AVAILABLE', ?, ?, ?)`,
          [
            randomUUID(),
            'WIN-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            winner.user_id,
            perWinnerPayout,
            bal[0]?.available_balance || perWinnerPayout,
            reasonText,
          ]
        );

        // Mark winner in participant table
        await conn.query(
          `UPDATE battle_participants
           SET is_winner = TRUE, winnings_amount = ?
           WHERE id = ?`,
          [perWinnerPayout, winner.id]
        );
      }
    });

    console.log(
      `[BattleService] Battle ${battle.room_code} concluded (${winReason}). Winner: ${winnerTeam}! Distributed ₹${prizePool}.`
    );

    try {
      getIO()?.to(`battle:${battle.room_code}`).emit('battle:match_concluded', {
        winnerTeam,
        winReason,
        prizePool,
      });
    } catch {}
  }

  /**
   * Claim forfeit victory if opponent failed to select stocks within readiness window
   */
  static async claimForfeit(battleIdOrCode: string | number, userId: number) {
    const battle =
      typeof battleIdOrCode === 'number' || /^\d+$/.test(String(battleIdOrCode))
        ? await BattleRepository.findById(Number(battleIdOrCode))
        : await BattleRepository.findByRoomCode(String(battleIdOrCode));

    if (!battle) throw ApiError.notFound('Battle not found');
    if (battle.status !== 'WAITING') {
      throw ApiError.badRequest('Battle is no longer in waiting state');
    }

    const participants = await BattleRepository.getParticipants(battle.id);
    const requiredPlayers = battle.mode === '1v1' ? 2 : battle.mode === '2v2' ? 4 : 8;
    if (participants.length < requiredPlayers) {
      throw ApiError.badRequest('Waiting for all player slots to fill before starting readiness countdown.');
    }

    const allPicks = await BattleRepository.getPortfolio(battle.id);
    const myParticipant = participants.find((p) => p.user_id === userId);
    if (!myParticipant) throw ApiError.badRequest('You are not a participant in this battle');

    const myPicks = allPicks.filter((item) => item.participant_id === myParticipant.id);
    if (!myParticipant.is_ready || myPicks.length === 0) {
      throw ApiError.badRequest('You must lock your own portfolio before you can claim forfeit.');
    }

    const myTeam = myParticipant.team;
    const oppTeam = myTeam === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
    const oppPlayers = participants.filter((p) => p.team === oppTeam);
    const oppUnready = oppPlayers.filter((p) => {
      const picks = allPicks.filter((item) => item.participant_id === p.id);
      return !p.is_ready || picks.length === 0;
    });

    if (oppUnready.length === 0) {
      throw ApiError.badRequest('All opponent players are ready with locked stocks.');
    }

    // Check elapsed readiness time (allow claiming after 30s)
    const readyAtMs = new Date(myParticipant.ready_at || myParticipant.updated_at).getTime();
    const elapsedSecs = Math.max(0, Math.floor((Date.now() - readyAtMs) / 1000));
    if (elapsedSecs < 30) {
      throw ApiError.badRequest(`Please allow opponent ${30 - elapsedSecs} more seconds to select stocks.`);
    }

    // Execute forfeit victory!
    await this.concludeBattle(battle.id, participants, 0, 0, 'FORFEIT', myTeam);

    const liveState = await this.getLiveBattleState(battle.id);
    try {
      getIO()?.to(`battle:${battle.room_code}`).emit('battle:live_update', liveState);
    } catch {}

    return {
      success: true,
      message: 'Opponent forfeited due to lack of stock selection! You have won the match and prize pool!',
      winnerTeam: myTeam,
    };
  }
}

