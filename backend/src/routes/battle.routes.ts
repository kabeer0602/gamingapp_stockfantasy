import { Router } from 'express';
import { BattleController } from '../controllers/battle.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', BattleController.listBattles);
router.get('/:idOrCode', BattleController.getBattle);
router.post('/', authenticateUser, BattleController.createBattle);
router.post('/:idOrCode/join', authenticateUser, BattleController.joinBattle);
router.post('/:idOrCode/portfolio', authenticateUser, BattleController.submitPortfolio);
router.post('/:idOrCode/claim-forfeit', authenticateUser, BattleController.claimForfeit);

export default router;
