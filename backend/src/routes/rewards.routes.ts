import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { GameController } from '../controllers/game.controller.js';

import { rewardsLimiter } from '../middleware/rate-limit.middleware.js';

const router = Router();

router.use(authenticateUser);

router.get('/', GameController.getDashboard);
router.post('/play', rewardsLimiter, GameController.playGame);
router.get('/candy-crush', GameController.getCandyCrush);
router.post('/candy-crush/complete', rewardsLimiter, GameController.submitCandyCrushLevel);
router.post('/convert', rewardsLimiter, GameController.convertPoints);

export default router;
