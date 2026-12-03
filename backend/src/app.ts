import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import path from 'path';
import { ENV } from './config/env.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/error.middleware.js';
import { ApiError } from './utils/api-error.js';
import { globalApiLimiter } from './middleware/rate-limit.middleware.js';
import { sentinelWafMiddleware } from './middleware/sentinel-waf.middleware.js';

export const app = express();

// Security: Institutional-Grade HTTP Header Hardening
// Defends against Clickjacking (X-Frame-Options), MIME-sniffing, XSS filtering, HSTS
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Performance: Response compression (Gzip/Brotli) reduces JSON & static payload by 60-80%
app.use(compression({ threshold: 1024 }));

// CORS configuration for local development and network devices (mobile on Wi-Fi)
const allowedOrigins = [
  ENV.CORS_ORIGIN,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'http://192.168.1.84:3000',
  'http://192.168.1.84:5000',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin, matched origin, or any local LAN IP (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
      if (!origin || allowedOrigins.includes(origin) || /^http:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin)) {
        callback(null, true);
      } else if (ENV.NODE_ENV === 'production') {
        callback(new Error('Blocked by CORS policy'));
      } else {
        callback(null, true); // Permissive in dev to avoid any mobile connection block
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  })
);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// CreativeAi Cyber Sentinel AI: Real-time WAF & Threat Defense Engine
app.use(sentinelWafMiddleware);

// Static file hosting for uploaded receipts/KYC
const staticUploads = path.resolve(process.cwd(), '..', 'public', 'uploads');
app.use('/uploads', express.static(staticUploads));

// Rate Limiting: Global protection against DDoS, scrapers, and bot storms
app.use('/api', globalApiLimiter);

// Mount REST API
app.use('/api', apiRouter);

// 404 handler
app.use((req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
});

// Centralized error handler
app.use(errorHandler);
