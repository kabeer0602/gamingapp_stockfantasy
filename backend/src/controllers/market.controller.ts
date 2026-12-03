import { Request, Response, NextFunction } from 'express';
import { MarketService } from '../services/market.service.js';
import { sendSuccess } from '../utils/api-response.js';
import { ApiError } from '../utils/api-error.js';

export class MarketController {
  static getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const type = req.query.type as 'STOCK' | 'CRYPTO' | undefined;
      const assets = MarketService.getAssets(type);
      return sendSuccess(res, assets);
    } catch (err) {
      next(err);
    }
  }

  static getBySymbol(req: Request, res: Response, next: NextFunction) {
    try {
      const { symbol } = req.params;
      const asset = MarketService.getAsset(symbol.toUpperCase());
      if (!asset) throw ApiError.notFound(`Asset ${symbol} not found`);
      return sendSuccess(res, asset);
    } catch (err) {
      next(err);
    }
  }
}
