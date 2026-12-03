import { Response, NextFunction } from 'express';
import { SupportRepository } from '../repositories/support.repository.js';
import { UserRepository } from '../repositories/user.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';

export class SupportController {
  static async getUserTickets(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const tickets = await SupportRepository.getUserTickets(req.user.userId);
      return sendSuccess(res, tickets);
    } catch (err) {
      next(err);
    }
  }

  static async getTicketById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const id = parseInt(req.params.id, 10);
      const ticket = await SupportRepository.getTicketById(id, req.user.userId);
      if (!ticket) throw ApiError.notFound('Ticket not found');
      return sendSuccess(res, ticket);
    } catch (err) {
      next(err);
    }
  }

  static async createTicket(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { category, subject, description, attachmentUrl } = req.body;
      const id = await SupportRepository.createTicket({
        userId: req.user.userId,
        category,
        subject,
        description,
        attachmentUrl,
      });
      return sendSuccess(res, { id }, 'Ticket created successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async addReply(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const ticketId = parseInt(req.params.id, 10);
      const { message } = req.body;

      const user = await UserRepository.findById(req.user.userId);
      await SupportRepository.addReply({
        ticketId,
        senderType: 'USER',
        senderId: req.user.userId,
        senderName: user?.name || 'Customer',
        message,
      });

      return sendSuccess(res, { replied: true }, 'Reply posted successfully');
    } catch (err) {
      next(err);
    }
  }

  static async adminGetAllTickets(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 15;
      const status = req.query.status as string;
      const category = req.query.category as string;
      const search = req.query.search as string;

      const result = await SupportRepository.getAllTicketsAdmin({ page, limit, status, category, search });
      return sendSuccess(res, result.tickets, 'Tickets fetched', 200, {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      });
    } catch (err) {
      next(err);
    }
  }

  static async adminGetTicketById(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id, 10);
      const ticket = await SupportRepository.getTicketById(id);
      if (!ticket) throw ApiError.notFound('Ticket not found');
      return sendSuccess(res, ticket);
    } catch (err) {
      next(err);
    }
  }

  static async adminReplyTicket(req: AdminAuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const ticketId = parseInt(req.params.id, 10);
      const { message, status } = req.body;

      await SupportRepository.addReply({
        ticketId,
        senderType: 'ADMIN',
        senderId: req.admin.adminId,
        senderName: req.admin.name || req.admin.username || 'Admin',
        message,
        updateStatusTo: status,
      });

      return sendSuccess(res, { replied: true }, 'Support agent response dispatched');
    } catch (err) {
      next(err);
    }
  }
}
