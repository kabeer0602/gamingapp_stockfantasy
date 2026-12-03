import { Router } from 'express';
import { WatchlistController } from '../controllers/watchlist.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticateUser, WatchlistController.getWatchlist);
router.post('/toggle', authenticateUser, WatchlistController.toggleWatchlist);
router.delete('/:symbol', authenticateUser, WatchlistController.removeFromWatchlist);

export default router;
