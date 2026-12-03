import { Response, NextFunction } from 'express';
import { AdminAuthenticatedRequest } from '../middleware/admin-auth.middleware.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AnnouncementRepository } from '../repositories/announcement.repository.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class AnnouncementController {
  // Admin: Get all announcements
  static async adminGetAllAnnouncements(
    req: AdminAuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const search = req.query.search as string;
      const type = req.query.type as string;
      const isActiveParam = req.query.isActive as string;
      const isActive = isActiveParam !== undefined ? isActiveParam === 'true' || isActiveParam === '1' : undefined;

      const announcements = await AnnouncementRepository.getAll({ search, type, isActive });
      return sendSuccess(res, announcements);
    } catch (err) {
      next(err);
    }
  }

  // Admin: Create new announcement & broadcast
  static async adminCreateAnnouncement(
    req: AdminAuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const {
        title,
        message,
        type,
        imageUrl,
        image_url,
        actionLabel,
        action_label,
        actionUrl,
        action_url,
        showPopup,
        show_popup,
        isActive,
        is_active,
        broadcastToNotifications,
      } = req.body;

      if (!title || !message) {
        throw ApiError.badRequest('Announcement title and message are required.');
      }

      const id = await AnnouncementRepository.create({
        title: title.trim(),
        message: message.trim(),
        type: (type || 'INFO').toUpperCase(),
        imageUrl: imageUrl ?? image_url ?? null,
        actionLabel: actionLabel ?? action_label ?? null,
        actionUrl: actionUrl ?? action_url ?? null,
        showPopup: showPopup !== undefined ? Boolean(showPopup) : (show_popup !== undefined ? Boolean(show_popup) : true),
        isActive: isActive !== undefined ? Boolean(isActive) : (is_active !== undefined ? Boolean(is_active) : true),
        adminId: req.admin.adminId,
        broadcastToNotifications: broadcastToNotifications !== false,
      });

      const created = await AnnouncementRepository.findById(id);
      return sendSuccess(res, created, 'Announcement created & broadcast successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  // Admin: Toggle active status
  static async adminToggleStatus(
    req: AdminAuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const id = parseInt(req.params.id, 10);
      const { isActive, is_active } = req.body;
      const nextStatus = isActive !== undefined ? Boolean(isActive) : Boolean(is_active);

      await AnnouncementRepository.toggleStatus(id, nextStatus);
      return sendSuccess(res, { id, is_active: nextStatus }, 'Announcement status updated');
    } catch (err) {
      next(err);
    }
  }

  // Admin: Delete announcement
  static async adminDeleteAnnouncement(
    req: AdminAuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!req.admin) throw ApiError.unauthorized();
      const id = parseInt(req.params.id, 10);
      await AnnouncementRepository.delete(id);
      return sendSuccess(res, { deleted: true }, 'Announcement deleted successfully');
    } catch (err) {
      next(err);
    }
  }

  // User: Get active popups
  static async userGetActivePopups(
    _req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const popups = await AnnouncementRepository.getActivePopups();
      return sendSuccess(res, popups);
    } catch (err) {
      next(err);
    }
  }

  // User: Get all active announcements
  static async userGetActiveAnnouncements(
    _req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const announcements = await AnnouncementRepository.getActive();
      return sendSuccess(res, announcements);
    } catch (err) {
      next(err);
    }
  }
}
