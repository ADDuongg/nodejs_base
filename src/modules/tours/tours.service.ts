import { NotFoundError } from '../../common/errors';
import { REDIS_KEYS } from '../../config';
import { CacheService } from '../../infrastructure/redis/cache.service';
import { buildPaginatedResult, parsePagination } from '../../shared/pagination';
import { createToursRepository } from './tours.repository';
import { Env } from '../../config';

export function createToursService(
  toursRepo: ReturnType<typeof createToursRepository>,
  cache: CacheService,
  config: Env,
) {
  return {
    async list(query: { page?: string; limit?: string }) {
      const params = parsePagination(query);
      const cacheKey = `list:${params.page}:${params.limit}`;
      const cached = await cache.get<ReturnType<typeof buildPaginatedResult>>(REDIS_KEYS.search(cacheKey));
      if (cached) return cached;

      const [data, total] = await Promise.all([
        toursRepo.findPublished(params),
        toursRepo.countPublished(),
      ]);
      const result = buildPaginatedResult(data, total, params);
      await cache.set(REDIS_KEYS.search(cacheKey), result, config.CACHE_TOUR_TTL);
      return result;
    },

    async getById(id: string) {
      const cacheKey = REDIS_KEYS.tour(id);
      const cached = await cache.get(cacheKey);
      if (cached) return cached;

      const tour = await toursRepo.findById(id);
      if (!tour) throw new NotFoundError('Tour not found');
      await cache.set(cacheKey, tour, config.CACHE_TOUR_TTL);
      return tour;
    },
  };
}
