import { Request, Response, NextFunction } from 'express';
import { HealthService } from '../services/health-service';
import { ApiResponse, HealthStatus } from '../types';

export class HealthController {
  constructor(private healthService: HealthService) {}

  async getHealthStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const health: HealthStatus = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: this.healthService.getUptime(),
        service: {
          api: 'operational',
          cache: 'operational',
          database: 'operational',
        },
        system: this.healthService.getSystemInfo(),
        cache: this.healthService.getCacheInfo(),
      };

      const issues: string[] = [];

      if (health.cache.hitRate < 0) {
        health.service.cache = 'degraded';
        issues.push('Cache performance below expected');
      }

      const dbHealth = await this.healthService.checkDatabaseHealth();
      health.service.database = dbHealth.status;
      if (dbHealth.issue) {
        issues.push(dbHealth.issue);
      }

      if (health.system.memory.percentage > 90) {
        health.status = 'degraded';
        issues.push('High memory usage');
      }

      if (health.service.database === 'down' || health.service.cache === 'down') {
        health.status = 'unhealthy';
      } else if (issues.length > 0) {
        health.status = 'degraded';
      }

      const response: ApiResponse<HealthStatus> = {
        success: health.status === 'healthy',
        message:
          health.status === 'healthy'
            ? 'All systems operational'
            : health.status === 'degraded'
              ? 'System is operational with some issues'
              : 'System is experiencing issues',
        data: {
          ...health,
          ...(issues.length > 0 && { issues }),
        },
      };

      const statusCode =
        health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503;
      res.status(statusCode).json(response);
    } catch (error) {
      next(error);
    }
  }
}
