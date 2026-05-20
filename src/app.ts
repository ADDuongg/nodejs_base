import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { AppContext } from './composition-root';
import { requestIdMiddleware } from './middlewares/request-id.middleware';
import { createRequestLoggerMiddleware } from './middlewares/request-logger.middleware';
import { createErrorMiddleware, notFoundMiddleware } from './middlewares/error.middleware';
import { createHealthRouter } from './health/health.routes';
import { createApiRouter } from './routes';

/**
 * Express app factory — does NOT listen.
 * Middleware order is intentional (same contract as documented in ARCHITECTURE.md).
 */
export function createApp(ctx: AppContext): Express {
  const app = express();

  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(createRequestLoggerMiddleware(ctx.logger));
  app.use(
    helmet({
      contentSecurityPolicy: ctx.config.NODE_ENV === 'production',
    }),
  );
  app.use(
    cors({
      origin: ctx.config.CORS_ORIGINS,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  app.use(createHealthRouter(ctx.prisma, ctx.redis));
  app.use(ctx.config.API_PREFIX, createApiRouter(ctx));

  app.use(notFoundMiddleware);
  app.use(createErrorMiddleware(ctx.logger));

  return app;
}
