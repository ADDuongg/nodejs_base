import { NextFunction, Request, Response } from 'express';
import { Logger } from 'pino';

export function createRequestLoggerMiddleware(rootLogger: Logger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    req.log = rootLogger.child({ requestId: req.requestId });
    const start = Date.now();

    res.on('finish', () => {
      req.log.info(
        {
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
        },
        'request completed',
      );
    });

    next();
  };
}
