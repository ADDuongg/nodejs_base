import Redis from 'ioredis';

export interface CacheService {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  del(...keys: string[]): Promise<void>;
  delByPattern(pattern: string): Promise<void>;
}

export function createCacheService(redis: Redis): CacheService {
  return {
    async get<T>(key: string): Promise<T | null> {
      const raw = await redis.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    },

    async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
      await redis.setex(key, ttlSeconds, JSON.stringify(value));
    },

    async del(...keys: string[]): Promise<void> {
      if (keys.length > 0) await redis.del(...keys);
    },

    async delByPattern(pattern: string): Promise<void> {
      const stream = redis.scanStream({ match: pattern, count: 100 });
      const pipeline = redis.pipeline();
      let count = 0;
      for await (const keys of stream) {
        for (const key of keys as string[]) {
          pipeline.del(key);
          count++;
        }
      }
      if (count > 0) await pipeline.exec();
    },
  };
}
