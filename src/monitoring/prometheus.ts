import { Request, Response, NextFunction } from 'express';
import { Registry, Counter, Histogram, collectDefaultMetrics } from 'prom-client';
import { logger } from '../utils/logger';

let registry: Registry | null = null;
let httpRequestCounter: Counter<string> | null = null;
let httpRequestDuration: Histogram<string> | null = null;
let cacheHitCounter: Counter<string> | null = null;
let cacheMissCounter: Counter<string> | null = null;

export const initializePrometheus = (): void => {
  registry = new Registry();
  collectDefaultMetrics({ register: registry });

  httpRequestCounter = new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status'],
    registers: [registry],
  });

  httpRequestDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route'],
    buckets: [0.1, 0.5, 1, 2, 5],
    registers: [registry],
  });

  cacheHitCounter = new Counter({
    name: 'cache_hits_total',
    help: 'Total number of cache hits',
    registers: [registry],
  });

  cacheMissCounter = new Counter({
    name: 'cache_misses_total',
    help: 'Total number of cache misses',
    registers: [registry],
  });

  logger.info('Prometheus metrics initialized');
};

const normalizeRoute = (path: string, baseUrl?: string): string => {
  let fullPath = baseUrl ? `${baseUrl}${path}` : path;

  const normalized = fullPath
    .replace(/\/api\/v1\/users\/\d+/g, '/api/v1/users/:id')
    .replace(/\/api\/v1\/users\/\d+\/.*/g, '/api/v1/users/:id/*')
    .replace(/\/api\/v1\/cache-status/g, '/api/v1/cache-status')
    .replace(/\/api\/v1\/cache/g, '/api/v1/cache')
    .replace(/\/\d+/g, '/:id')
    .replace(/\/[a-f0-9-]{36}/gi, '/:id')
    .replace(/\/[a-f0-9]{24}/gi, '/:id');

  return normalized;
};

const shouldTrackRoute = (path: string): boolean => {
  const excludedPaths = ['/metrics', '/favicon', '/swagger-ui', '/api-docs'];

  return !excludedPaths.some((excluded) => path.startsWith(excluded));
};

export const prometheusMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  if (!httpRequestCounter || !httpRequestDuration) {
    next();
    return;
  }

  if (!shouldTrackRoute(req.path)) {
    next();
    return;
  }

  const startTime = Date.now();

  res.on('finish', () => {
    const duration = (Date.now() - startTime) / 1000;
    const routePath = req.route?.path || req.path;
    const normalizedRoute = normalizeRoute(routePath, req.baseUrl);
    httpRequestCounter!.inc({
      method: req.method,
      route: normalizedRoute,
      status: res.statusCode.toString(),
    });
    httpRequestDuration!.observe({ method: req.method, route: normalizedRoute }, duration);
  });

  next();
};

export const recordCacheHit = (): void => {
  cacheHitCounter?.inc();
};

export const recordCacheMiss = (): void => {
  cacheMissCounter?.inc();
};

export const getMetrics = async (): Promise<string> => {
  if (!registry) {
    return '';
  }
  return registry.metrics();
};
