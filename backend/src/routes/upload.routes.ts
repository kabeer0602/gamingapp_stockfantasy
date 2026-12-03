import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

import { uploadLimiter } from '../middleware/rate-limit.middleware.js';
import { verifyUserToken, verifyAdminToken } from '../utils/jwt.js';
import { ENV } from '../config/env.js';

const router = Router();

// Ensure upload directory exists
const uploadDir = path.resolve(process.cwd(), '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Authentication verification: Allow authenticated users or administrators
function requireAnyAuth(req: Request, _res: Response, next: NextFunction) {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && (req.cookies[ENV.USER_COOKIE_NAME] || req.cookies[ENV.ADMIN_COOKIE_NAME])) {
    token = req.cookies[ENV.USER_COOKIE_NAME] || req.cookies[ENV.ADMIN_COOKIE_NAME];
  }

  if (!token) {
    return next(ApiError.unauthorized('Authentication required to upload files'));
  }

  const userPayload = verifyUserToken(token);
  if (userPayload && userPayload.userId) {
    return next();
  }

  const adminPayload = verifyAdminToken(token);
  if (adminPayload && adminPayload.adminId) {
    return next();
  }

  return next(ApiError.unauthorized('Invalid or expired authentication token'));
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const rawExt = path.extname(file.originalname).toLowerCase();
    const safeExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf', '.webm', '.ogg', '.mp3', '.wav', '.m4a'];
    const ext = safeExts.includes(rawExt) ? rawExt : '.bin';
    cb(null, `${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'application/pdf',
      'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/aac', 'audio/x-m4a'
    ];
    if (allowed.includes(file.mimetype) || file.mimetype.startsWith('audio/') || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only standard images and audio recordings are accepted.'));
    }
  },
});

router.post(
  '/',
  uploadLimiter,
  requireAnyAuth,
  upload.single('file'),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw ApiError.badRequest('No file uploaded');
      }
      const fileUrl = `/uploads/${req.file.filename}`;
      return sendSuccess(res, { url: fileUrl, filename: req.file.filename }, 'File uploaded successfully', 201);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
