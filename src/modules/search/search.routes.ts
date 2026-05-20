import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler';
import { createToursRepository } from '../tours/tours.repository';
import { PrismaClient } from '../../lib/prisma';
import { parsePagination, buildPaginatedResult } from '../../shared/pagination';
import { CacheService } from '../../infrastructure/redis/cache.service';
import { REDIS_KEYS } from '../../config';
import { hashObject } from '../../utils/hash';
import { Env } from '../../config';

export function createSearchRouter(prisma: PrismaClient, cache: CacheService, config: Env): Router {
  const toursRepo = createToursRepository(prisma);
  const router = Router();

  router.get(
    '/tours',
    asyncHandler(async (req, res) => {
      const q = (req.query.q as string) || '';
      if (!q.trim()) {
        res.status(400).json({ success: false, error: { message: 'Query param q is required' } });
        return;
      }

      const params = parsePagination(req.query as { page?: string; limit?: string });
      const cacheKey = REDIS_KEYS.search(hashObject({ q, ...params }));
      const cached = await cache.get(cacheKey);
      if (cached) {
        res.json({ success: true, ...(cached as object) });
        return;
      }

      const [data, total] = await Promise.all([
        toursRepo.search(q, params),
        toursRepo.countSearch(q),
      ]);
      const result = buildPaginatedResult(data, total, params);
      await cache.set(cacheKey, result, config.CACHE_SEARCH_TTL);
      res.json({ success: true, ...result });
    }),
  );

  return router;
}
