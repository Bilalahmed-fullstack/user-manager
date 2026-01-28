import dotenv from 'dotenv';

dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  enablePrometheus: process.env.ENABLE_PROMETHEUS === 'true',
  cache: {
    ttlSeconds: parseInt(process.env.CACHE_TTL_SECONDS || '60', 10),
  },
  rateLimit: {
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '10', 10),
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    burst: parseInt(process.env.RATE_LIMIT_BURST || '5', 10),
    burstWindowMs: parseInt(process.env.RATE_LIMIT_BURST_WINDOW_MS || '10000', 10),
  },
  database: {
    mockDelayMs: 200,
  },
};
