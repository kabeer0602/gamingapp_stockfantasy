import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { WatchlistRepository } from '../repositories/watchlist.repository.js';
import { MarketService } from '../services/market.service.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class WatchlistController {
  static async getWatchlist(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const rows = await WatchlistRepository.getUserWatchlist(req.user.userId);
      
      // Enrich with live market prices
      const enriched = rows.map((item) => {
        const live = MarketService.getAsset(item.symbol);
        return {
          ...item,
          currentPrice: live?.currentPrice ?? 0,
          change24h: live?.change24h ?? 0,
          changePercent: live?.changePercent ?? 0,
          high24h: live?.high24h ?? 0,
          low24h: live?.low24h ?? 0,
          volume: live?.volume ?? 'N/A',
          category: live?.category ?? '',
        };
      });

      return sendSuccess(res, enriched);
    } catch (err) {
      next(err);
    }
  }

  static async toggleWatchlist(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { symbol, name, assetType } = req.body;
      if (!symbol) throw ApiError.badRequest('Symbol is required');

      const isListed = await WatchlistRepository.isWatchlisted(req.user.userId, symbol);
      if (isListed) {
        await WatchlistRepository.removeFromWatchlist(req.user.userId, symbol);
        return sendSuccess(res, { watchlisted: false, symbol }, 'Removed from watchlist');
      } else {
        const asset = MarketService.getAsset(symbol);
        await WatchlistRepository.addToWatchlist(
          req.user.userId,
          symbol,
          name || asset?.name || symbol,
          assetType || asset?.type || 'STOCK'
        );
        return sendSuccess(res, { watchlisted: true, symbol }, 'Added to watchlist');
      }
    } catch (err) {
      next(err);
    }
  }

  static async removeFromWatchlist(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw ApiError.unauthorized();
      const { symbol } = req.params;
      await WatchlistRepository.removeFromWatchlist(req.user.userId, symbol);
      return sendSuccess(res, { symbol }, 'Removed from watchlist');
    } catch (err) {
      next(err);
    }
  }
}
