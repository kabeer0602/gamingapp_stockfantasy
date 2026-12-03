import { Router } from 'express';
import { MarketController } from '../controllers/market.controller.js';

const router = Router();

router.get('/', MarketController.getAll);
router.get('/:symbol', MarketController.getBySymbol);

export default router;
