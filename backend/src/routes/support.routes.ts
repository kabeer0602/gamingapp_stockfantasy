import { Router } from 'express';
import { SupportController } from '../controllers/support.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { SupportTicketSchema, TicketReplySchema } from '../validation/schemas.js';

const router = Router();

router.use(authenticateUser);

router.get('/', SupportController.getUserTickets);
router.get('/:id', SupportController.getTicketById);
router.post('/', validateBody(SupportTicketSchema), SupportController.createTicket);
router.post('/:id/reply', validateBody(TicketReplySchema), SupportController.addReply);

export default router;
