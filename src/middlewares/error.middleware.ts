import { NextFunction, Request, Response } from 'express';
import { AppError } from '../common/errors';
import { Logger } from 'pino';

export function createErrorMiddleware(logger: Logger) {
  return (err: Error, req: Request, res: Response, _next: NextFunction): void => {
    const requestLogger = req.log ?? logger;

    if (err instanceof AppError) {
      if (!err.isOperational) {
        requestLogger.error({ err, requestId: req.requestId }, 'non-operational error');
      }
      res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
        },
        requestId: req.requestId,
      });
      return;
    }

    requestLogger.error({ err, requestId: req.requestId }, 'unhandled error');
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message:
          process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
      },
      requestId: req.requestId,
    });
  };
}

export function notFoundMiddleware(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} not found` },
    requestId: req.requestId,
  });
}
