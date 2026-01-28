import { Request, Response, NextFunction } from 'express';
import { RateLimitError } from '../utils/errors';
import { config } from '../config';
import { logger } from '../utils/logger';

interface RateLimitState {
  requests: number[];
  burstRequests: number[];
}

class TokenBucketRateLimiter {
  private clients: Map<string, RateLimitState>;
  private maxRequests: number;
  private windowMs: number;
  private burst: number;
  private burstWindowMs: number;
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.clients = new Map();
    this.maxRequests = config.rateLimit.maxRequests;
    this.windowMs = config.rateLimit.windowMs;
    this.burst = config.rateLimit.burst;
    this.burstWindowMs = config.rateLimit.burstWindowMs;

    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [ip, state] of this.clients.entries()) {
      state.requests = state.requests.filter((time) => now - time < this.windowMs);
      state.burstRequests = state.burstRequests.filter((time) => now - time < this.burstWindowMs);

      if (state.requests.length === 0 && state.burstRequests.length === 0) {
        this.clients.delete(ip);
      }
    }
  }

  private getClientState(ip: string): RateLimitState {
    if (!this.clients.has(ip)) {
      this.clients.set(ip, { requests: [], burstRequests: [] });
    }
    return this.clients.get(ip)!;
  }

  checkLimit(ip: string): { allowed: boolean; retryAfter?: number } {
    const now = Date.now();
    const state = this.getClientState(ip);

    state.requests = state.requests.filter((time) => now - time < this.windowMs);
    state.burstRequests = state.burstRequests.filter((time) => now - time < this.burstWindowMs);

    if (state.burstRequests.length >= this.burst) {
      const oldestBurst = Math.min(...state.burstRequests);
      const retryAfter = Math.ceil((oldestBurst + this.burstWindowMs - now) / 1000);
      return { allowed: false, retryAfter };
    }

    if (state.requests.length >= this.maxRequests) {
      const oldestRequest = Math.min(...state.requests);
      const retryAfter = Math.ceil((oldestRequest + this.windowMs - now) / 1000);
      return { allowed: false, retryAfter };
    }

    state.requests.push(now);
    state.burstRequests.push(now);

    return { allowed: true };
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.clients.clear();
  }
}

const rateLimiter = new TokenBucketRateLimiter();

export const rateLimitMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const result = rateLimiter.checkLimit(ip);

  if (!result.allowed) {
    logger.warn({ ip, retryAfter: result.retryAfter }, 'Rate limit exceeded');
    const retryMessage = result.retryAfter
      ? `Too many requests. Please wait ${result.retryAfter} second${result.retryAfter > 1 ? 's' : ''} before trying again.`
      : 'Too many requests. Please slow down and try again later.';

    const error = new RateLimitError(retryMessage, result.retryAfter);
    res.status(429).json({
      success: false,
      error: error.message,
      retryAfter: result.retryAfter,
      message: retryMessage,
    });
    return;
  }

  next();
};
