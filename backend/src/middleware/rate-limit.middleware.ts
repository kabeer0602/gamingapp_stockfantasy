import rateLimit from 'express-rate-limit';
import { ApiError } from '../utils/api-error.js';

/**
 * CreativeAi Platform — Multi-Tier Anti-Bot & Brute-Force Rate Limiters
 */

// 1. Strict Authentication Limiter (Protects login, register, PIN/password reset from brute-force & credential stuffing)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Max 20 attempts per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      ApiError.tooManyRequests(
        'Too many authentication requests from this IP address. Anti-bot protection engaged. Please try again in 15 minutes.'
      )
    );
  },
  skip: (req) => req.method === 'OPTIONS',
});

// 2. Financial Operations Limiter (Protects orders, withdrawals, and deposits from automated rapid-fire bots)
export const financialLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 30, // Max 30 transaction attempts per minute
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      ApiError.tooManyRequests(
        'High-frequency transaction activity detected. To protect your portfolio, please wait a few seconds before trying again.'
      )
    );
  },
  skip: (req) => req.method === 'OPTIONS',
});

// 3. Rewards / Daily Gaming Limiter (Prevents click-macro bots from hammering the game server)
export const rewardsLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 25, // Max 25 actions per minute
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      ApiError.tooManyRequests(
        'Too many gaming requests in a short period. Please pace your gameplay.'
      )
    );
  },
  skip: (req) => req.method === 'OPTIONS',
});

// 4. File Upload Limiter (Prevents disk filling / resource exhaustion)
export const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 30, // Max 30 uploads per 10 minutes
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      ApiError.tooManyRequests(
        'File upload frequency limit reached. Please wait a few minutes before uploading more documents.'
      )
    );
  },
  skip: (req) => req.method === 'OPTIONS',
});

// 5. Global API Guardian Limiter (Prevents automated scrapers and DDoS floods)
export const globalApiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 300, // Generous 300 requests per minute for normal UI browsing
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      ApiError.tooManyRequests(
        'Platform traffic limit exceeded. Please wait a moment before sending more requests.'
      )
    );
  },
  skip: (req) => req.method === 'OPTIONS',
});
