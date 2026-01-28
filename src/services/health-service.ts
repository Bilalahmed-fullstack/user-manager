import { UserRepository } from '../repositories/user-repository';
import { CacheService } from './cache-service';
import { SystemInfo, CacheInfo, DatabaseHealthStatus } from '../types';

export class HealthService {
  private startTime: number;
  private repository: UserRepository;

  constructor(private cacheService: CacheService) {
    this.startTime = Date.now();
    this.repository = new UserRepository();
  }

  getUptime(): number {
    return Math.floor((Date.now() - this.startTime) / 1000);
  }

  getSystemInfo(): SystemInfo {
    const memUsage = process.memoryUsage();
    const totalMemory = memUsage.heapTotal + memUsage.external;
    const usedMemory = memUsage.heapUsed + memUsage.external;
    const percentage = (usedMemory / totalMemory) * 100;

    return {
      memory: {
        used: Math.round(usedMemory / 1024 / 1024),
        total: Math.round(totalMemory / 1024 / 1024),
        percentage: Math.round(percentage * 100) / 100,
      },
      nodeVersion: process.version,
      platform: process.platform,
    };
  }

  getCacheInfo(): CacheInfo {
    const stats = this.cacheService.getStats();
    const totalRequests = stats.hits + stats.misses;
    const hitRate = totalRequests > 0 ? (stats.hits / totalRequests) * 100 : 0;

    return {
      size: stats.size,
      hits: stats.hits,
      misses: stats.misses,
      hitRate: Math.round(hitRate * 100) / 100,
    };
  }

  async checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
    try {
      const exists = await this.repository.exists(1);
      if (!exists && Object.keys(this.repository.getAllUsers()).length === 0) {
        return { status: 'degraded', issue: 'Database connectivity issues' };
      }
      return { status: 'operational' };
    } catch (error) {
      return { status: 'degraded', issue: 'Database read test failed' };
    }
  }
}
