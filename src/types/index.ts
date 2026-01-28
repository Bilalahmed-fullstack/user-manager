export interface User {
  id: number;
  name: string;
  email: string;
}

export interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  averageResponseTime: number;
  hitRate?: number;
}

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  burst: number;
  burstWindowMs: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface CacheStatusResponse {
  cacheSize: number;
  hits: number;
  misses: number;
  hitRate: number;
  averageResponseTime: number;
}

export interface SystemInfo {
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  nodeVersion: string;
  platform: string;
}

export interface CacheInfo {
  size: number;
  hits: number;
  misses: number;
  hitRate: number;
}

export interface DatabaseHealthStatus {
  status: 'operational' | 'degraded' | 'down';
  issue?: string;
}

export interface ServiceStatus {
  api: 'operational' | 'degraded' | 'down';
  cache: 'operational' | 'degraded' | 'down';
  database: 'operational' | 'degraded' | 'down';
}

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  service: ServiceStatus;
  system: SystemInfo;
  cache: CacheInfo;
  issues?: string[];
}
