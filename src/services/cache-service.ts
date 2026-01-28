import { CacheStats, CacheStatusResponse } from '../types';
import { getCacheInstance } from './cache-instance';

export class CacheService {
  private cache = getCacheInstance();

  getStats(): CacheStats {
    return this.cache.getStats();
  }

  getCacheStatus(): CacheStatusResponse {
    const stats = this.cache.getStats();
    const totalRequests = stats.hits + stats.misses;
    const hitRate = totalRequests > 0 ? (stats.hits / totalRequests) * 100 : 0;

    return {
      cacheSize: stats.size,
      hits: stats.hits,
      misses: stats.misses,
      hitRate: parseFloat(hitRate.toFixed(2)),
      averageResponseTime: parseFloat(stats.averageResponseTime.toFixed(2)),
    };
  }

  clearCache(): void {
    this.cache.clear();
  }
}
