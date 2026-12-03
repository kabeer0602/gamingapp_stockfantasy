import { Router } from 'express';
import { ChatController } from '../controllers/chat.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/direct/:friendId', authenticateUser, ChatController.getDirectMessages);
router.post('/direct/:friendId', authenticateUser, ChatController.sendDirectMessage);

router.get('/battle/:roomCode', authenticateUser, ChatController.getBattleMessages);
router.post('/battle/:roomCode', authenticateUser, ChatController.sendBattleMessage);

export default router;
