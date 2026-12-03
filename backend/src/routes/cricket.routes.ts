import { Router } from 'express';
import { CricketController } from '../controllers/cricket.controller.js';
import { requireUserAuth, optionalUserAuth } from '../middleware/auth.middleware.js';

const router = Router();

// Tournaments & Lobby
router.get('/tournaments', optionalUserAuth, CricketController.listTournaments);
router.get('/tournaments/:idOrCode', optionalUserAuth, CricketController.getTournament);
router.post('/tournaments', requireUserAuth, CricketController.createTournament);
router.post('/tournaments/:idOrCode/join', requireUserAuth, CricketController.joinTournament);
router.post('/tournaments/:idOrCode/ready', requireUserAuth, CricketController.setReady);
router.post('/tournaments/:idOrCode/start-auction', requireUserAuth, CricketController.startAuction);
router.post('/tournaments/:idOrCode/auction/start', requireUserAuth, CricketController.startAuction);

// Players Catalogue & Form (Cricbuzz Adapter)
router.get('/players', CricketController.listPlayers);
router.get('/players/:id', CricketController.getPlayer);

// Live Auction Bidding & Lots
router.get('/tournaments/:idOrCode/auction/lot', optionalUserAuth, CricketController.getActiveLot);
router.post('/tournaments/:idOrCode/bid', requireUserAuth, CricketController.placeBid);
router.post('/tournaments/:idOrCode/auction/bid', requireUserAuth, CricketController.placeBid);

// Squad, Playing XI, Batting Order & 20-Over Bowling Plan
router.get('/tournaments/:idOrCode/squad', optionalUserAuth, CricketController.getSquad);
router.get('/tournaments/:idOrCode/participants/:participantId/squad', optionalUserAuth, CricketController.getSquad);
router.get('/tournaments/:idOrCode/participants/:participantId/strategy', optionalUserAuth, CricketController.getSquad);
router.post('/tournaments/:idOrCode/strategy', requireUserAuth, CricketController.submitStrategy);

// 2D Match Simulator & Scorecards
router.get('/matches/:matchId', optionalUserAuth, CricketController.getMatch);
router.post('/matches/:matchId/simulate', requireUserAuth, CricketController.simulateMatch);

// Standings & Leaderboards
router.get('/tournaments/:idOrCode/standings', optionalUserAuth, CricketController.getStandings);

export default router;
