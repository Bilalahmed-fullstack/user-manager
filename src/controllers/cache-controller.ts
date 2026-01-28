import { Request, Response, NextFunction } from 'express';
import { CacheService } from '../services/cache-service';
import { ApiResponse, CacheStatusResponse } from '../types';

export class CacheController {
  constructor(private cacheService: CacheService) {}

  async getCacheStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const cacheStatus = this.cacheService.getCacheStatus();

      const response: ApiResponse<CacheStatusResponse> = {
        success: true,
        message: 'Cache statistics retrieved successfully',
        data: cacheStatus,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async clearCache(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      this.cacheService.clearCache();
      const response: ApiResponse<null> = {
        success: true,
        message: 'Cache cleared successfully',
      };
      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}
