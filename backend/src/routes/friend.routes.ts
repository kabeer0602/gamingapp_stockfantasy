import { Router } from 'express';
import { FriendController } from '../controllers/friend.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticateUser, FriendController.getFriends);
router.get('/search', authenticateUser, FriendController.search);
router.post('/request', authenticateUser, FriendController.sendRequest);
router.post('/:friendId/respond', authenticateUser, FriendController.respondRequest);
router.delete('/:friendId', authenticateUser, FriendController.removeFriend);

export default router;
