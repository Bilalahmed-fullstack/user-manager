import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const method = req.method;
    const url = req.originalUrl || req.url;
    const status = res.statusCode;
    const ip = req.ip || req.socket.remoteAddress || 'unknown';

    logger.info(
      {
        method,
        url,
        status,
        duration,
        ip,
      },
      `${method} ${url} ${status} ${duration}ms`
    );
  });

  next();
};
