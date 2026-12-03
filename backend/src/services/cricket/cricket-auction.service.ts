import { withTransaction, query, execute, queryOne } from '../../config/db.js';
import { CricketRepository } from '../../repositories/cricket.repository.js';
import { ApiError } from '../../utils/api-error.js';
import { RowDataPacket } from 'mysql2';
import { getIO } from '../../socket.js';

export class CricketAuctionService {
  /**
   * Get currently active auction lot for a tournament
   */
  static async getCurrentLot(tournamentId: number) {
    const lots = await CricketRepository.getAuctionLots(tournamentId);
    return lots.find((l) => l.status === 'ACTIVE') || null;
  }

  /**
   * Place a concurrency-safe bid on an active auction lot
   */
  static async placeBid(params: {
    tournamentId: number;
    lotId: number;
    userId: number;
    bidAmount: number;
  }) {
    const bidAmount = Math.floor(Number(params.bidAmount));
    if (isNaN(bidAmount) || bidAmount <= 0) {
      throw ApiError.badRequest('Invalid bid amount');
    }

    return await withTransaction(async (conn) => {
      // 1. Verify tournament and lock
      const [tournRows] = await conn.query<RowDataPacket[]>(
        'SELECT * FROM cricket_tournaments WHERE id = ? FOR UPDATE',
        [params.tournamentId]
      );
      const tournament = tournRows[0];
      if (!tournament) throw ApiError.notFound('Tournament not found');
      if (tournament.status !== 'AUCTION') {
        throw ApiError.badRequest('Auction is not currently in progress');
      }

      // 2. Verify lot and lock
      const [lotRows] = await conn.query<RowDataPacket[]>(
        'SELECT l.*, p.name as player_name, p.base_price_credits FROM cricket_auction_lots l JOIN cricket_players p ON p.id = l.player_id WHERE l.id = ? AND l.tournament_id = ? FOR UPDATE',
        [params.lotId, params.tournamentId]
      );
      const lot = lotRows[0];
      if (!lot) throw ApiError.notFound('Auction lot not found');
      if (lot.status !== 'ACTIVE') {
        throw ApiError.badRequest('This lot is not currently open for bidding');
      }

      // 3. Verify participant and lock purse
      const [partRows] = await conn.query<RowDataPacket[]>(
        'SELECT * FROM cricket_participants WHERE tournament_id = ? AND user_id = ? FOR UPDATE',
        [params.tournamentId, params.userId]
      );
      const participant = partRows[0];
      if (!participant) {
        throw ApiError.badRequest('You are not a registered participant in this tournament');
      }

      // Check self-outbidding
      if (lot.current_bidder_participant_id === participant.id) {
        throw ApiError.badRequest('You already hold the highest bid on this player!');
      }

      // Check squad size limit (max 15 players)
      const [squadRows] = await conn.query<RowDataPacket[]>(
        'SELECT COUNT(*) as count FROM cricket_squads WHERE tournament_id = ? AND participant_id = ?',
        [params.tournamentId, participant.id]
      );
      const squadCount = squadRows[0]?.count || 0;
      if (squadCount >= (tournament.squad_size_max || 15)) {
        throw ApiError.badRequest(`Your squad is already full (Maximum ${tournament.squad_size_max || 15} players).`);
      }

      // 4. Validate bid increment
      const minIncrement = 10;
      const minRequired = lot.bid_count === 0 ? lot.base_price_credits : lot.current_bid_credits + minIncrement;
      if (bidAmount < minRequired) {
        throw ApiError.badRequest(
          `Bid too low. Minimum required bid is ${minRequired} credits (Current bid: ${lot.current_bid_credits}).`
        );
      }

      // 5. Validate virtual purse solvency
      // Ensure user keeps at least 20 credits per remaining spot needed to field a team
      const neededPlayers = Math.max(0, 11 - squadCount - 1);
      const reserveForSquad = neededPlayers * 20;
      if (participant.purse_remaining < bidAmount + reserveForSquad) {
        throw ApiError.badRequest(
          `Insufficient purse. You have ${participant.purse_remaining} credits, but bidding ${bidAmount} leaves insufficient reserve (${reserveForSquad} credits) to complete an 11-player squad.`
        );
      }

      // 6. Anti-sniping rule: If bid placed within last 5 seconds, extend timer by 5 seconds
      const now = new Date();
      let endsAt = lot.ends_at ? new Date(lot.ends_at) : new Date(now.getTime() + 15000);
      const remainingSecs = Math.max(0, Math.floor((endsAt.getTime() - now.getTime()) / 1000));
      let wasExtended = false;

      if (remainingSecs <= 5) {
        endsAt = new Date(now.getTime() + 6000); // extend to 6 seconds
        wasExtended = true;
      }

      // 7. Record bid
      await conn.query(
        `INSERT INTO cricket_auction_bids (lot_id, tournament_id, participant_id, user_id, bid_amount_credits)
         VALUES (?, ?, ?, ?, ?)`,
        [lot.id, params.tournamentId, participant.id, params.userId, bidAmount]
      );

      // 8. Update lot
      await conn.query(
        `UPDATE cricket_auction_lots
         SET current_bid_credits = ?,
             current_bidder_participant_id = ?,
             bid_count = bid_count + 1,
             ends_at = ?,
             timer_seconds_remaining = ?
         WHERE id = ?`,
        [bidAmount, participant.id, endsAt, Math.max(1, Math.floor((endsAt.getTime() - now.getTime()) / 1000)), lot.id]
      );

      const io = getIO();
      const broadcastPayload = {
        tournamentId: params.tournamentId,
        lotId: lot.id,
        playerName: lot.player_name,
        bidAmount,
        bidderParticipantId: participant.id,
        bidderTeamName: participant.team_name,
        wasExtended,
        endsAt: endsAt.toISOString(),
      };
      try {
        io?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:new_bid', broadcastPayload);
      } catch {}

      await CricketRepository.logAudit({
        tournamentId: params.tournamentId,
        action: 'BID_PLACED',
        userId: params.userId,
        details: { lotId: lot.id, playerName: lot.player_name, bidAmount },
      });

      return {
        success: true,
        lotId: lot.id,
        bidAmount,
        currentBidder: participant.team_name,
        wasExtended,
      };
    });
  }

  /**
   * Conclude an active lot (sold or unsold) and transition to next lot
   */
  static async concludeLot(lotId: number) {
    const lot = await CricketRepository.getAuctionLot(lotId);
    if (!lot || lot.status !== 'ACTIVE') return null;

    const tournament = await CricketRepository.findTournamentById(lot.tournament_id);
    if (!tournament) return null;

    return await withTransaction(async (conn) => {
      let soldToParticipantId: number | null = null;
      let winningTeamName = '';

      if (lot.current_bidder_participant_id && lot.current_bid_credits > 0) {
        // SOLD
        soldToParticipantId = lot.current_bidder_participant_id;

        // 1. Mark lot as SOLD
        await conn.query(
          "UPDATE cricket_auction_lots SET status = 'SOLD' WHERE id = ?",
          [lot.id]
        );

        // 2. Add to winner squad
        await conn.query(
          `INSERT INTO cricket_squads (tournament_id, participant_id, player_id, purchase_price_credits)
           VALUES (?, ?, ?, ?)`,
          [tournament.id, soldToParticipantId, lot.player_id, lot.current_bid_credits]
        );

        // 3. Deduct from winner purse
        await conn.query(
          `UPDATE cricket_participants
           SET purse_remaining = purse_remaining - ?
           WHERE id = ?`,
          [lot.current_bid_credits, soldToParticipantId]
        );

        const [partRows] = await conn.query<RowDataPacket[]>(
          'SELECT team_name, purse_remaining FROM cricket_participants WHERE id = ?',
          [soldToParticipantId]
        );
        winningTeamName = partRows[0]?.team_name || 'Winning Team';

        try {
          getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:lot_sold', {
            tournamentId: tournament.id,
            lotId: lot.id,
            playerId: lot.player_id,
            playerName: lot.player?.name,
            soldPrice: lot.current_bid_credits,
            winnerParticipantId: soldToParticipantId,
            winnerTeamName: winningTeamName,
            remainingPurse: partRows[0]?.purse_remaining,
          });
        } catch {}
      } else {
        // UNSOLD
        await conn.query(
          "UPDATE cricket_auction_lots SET status = 'UNSOLD' WHERE id = ?",
          [lot.id]
        );

        try {
          getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:lot_unsold', {
            tournamentId: tournament.id,
            lotId: lot.id,
            playerId: lot.player_id,
            playerName: lot.player?.name,
          });
        } catch {}
      }

      // 4. Find next pending lot
      const [nextRows] = await conn.query<RowDataPacket[]>(
        "SELECT id FROM cricket_auction_lots WHERE tournament_id = ? AND status = 'PENDING' ORDER BY lot_number ASC LIMIT 1",
        [tournament.id]
      );
      const nextLot = nextRows[0];

      if (nextLot) {
        // Activate next lot
        const timerSecs = tournament.bid_timer_seconds || 15;
        const now = new Date();
        const endsAt = new Date(now.getTime() + timerSecs * 1000);

        await conn.query(
          "UPDATE cricket_auction_lots SET status = 'ACTIVE', timer_seconds_remaining = ?, started_at = ?, ends_at = ? WHERE id = ?",
          [timerSecs, now, endsAt, nextLot.id]
        );

        await conn.query(
          'UPDATE cricket_tournaments SET current_lot_id = ? WHERE id = ?',
          [nextLot.id, tournament.id]
        );

        const fullNext = await CricketRepository.getAuctionLot(nextLot.id);
        try {
          getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:lot_changed', {
            tournamentId: tournament.id,
            lot: fullNext,
          });
        } catch {}
      } else {
        // All lots finished! Transition tournament to SQUAD_SELECTION
        await conn.query(
          "UPDATE cricket_tournaments SET status = 'SQUAD_SELECTION', current_lot_id = NULL WHERE id = ?",
          [tournament.id]
        );

        try {
          getIO()?.to(`cricket:tournament:${tournament.room_code}`).emit('cricket:auction_concluded', {
            tournamentId: tournament.id,
            status: 'SQUAD_SELECTION',
          });
        } catch {}
      }

      return {
        concludedLotId: lot.id,
        isSold: Boolean(soldToParticipantId),
        soldTo: winningTeamName,
        nextLotId: nextLot?.id || null,
      };
    });
  }

  /**
   * Periodic auction timer worker called by socket engine daemon
   */
  static async processActiveAuctionTimers() {
    try {
      const activeTournaments = await query<RowDataPacket>(
        "SELECT id, room_code FROM cricket_tournaments WHERE status = 'AUCTION'"
      );

      for (const t of activeTournaments) {
        const lotRows = await query<RowDataPacket>(
          "SELECT id, ends_at, timer_seconds_remaining FROM cricket_auction_lots WHERE tournament_id = ? AND status = 'ACTIVE' LIMIT 1",
          [t.id]
        );
        const lot = lotRows[0];
        if (!lot) continue;

        const now = Date.now();
        const endsAt = lot.ends_at ? new Date(lot.ends_at).getTime() : now;
        const diffSecs = Math.max(0, Math.floor((endsAt - now) / 1000));

        if (diffSecs <= 0) {
          // Timer expired: auto-conclude lot
          await this.concludeLot(lot.id);
        } else {
          // Update seconds remaining
          await execute(
            'UPDATE cricket_auction_lots SET timer_seconds_remaining = ? WHERE id = ?',
            [diffSecs, lot.id]
          );
        }
      }
    } catch (err) {
      // background jitter ignore
    }
  }
}
