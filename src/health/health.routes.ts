import { Router, Request, Response } from 'express';
import { PrismaClient } from '../lib/prisma';
import Redis from 'ioredis';
import { asyncHandler } from '../utils/async-handler';

export function createHealthRouter(prisma: PrismaClient, redis: Redis): Router {
  const router = Router();

  router.get(
    '/health',
    asyncHandler(async (_req: Request, res: Response) => {
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      });
    }),
  );

  router.get(
    '/ready',
    asyncHandler(async (_req: Request, res: Response) => {
      const checks: Record<string, string> = {};

      try {
        await prisma.$queryRaw`SELECT 1`;
        checks.database = 'ok';
      } catch {
        checks.database = 'fail';
      }

      try {
        const pong = await redis.ping();
        checks.redis = pong === 'PONG' ? 'ok' : 'fail';
      } catch {
        checks.redis = 'fail';
      }

      const ready = Object.values(checks).every((v) => v === 'ok');
      res.status(ready ? 200 : 503).json({
        status: ready ? 'ready' : 'not_ready',
        checks,
        timestamp: new Date().toISOString(),
      });
    }),
  );

  return router;
}
