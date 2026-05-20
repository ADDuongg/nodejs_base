import Redis from 'ioredis';
import { REDIS_KEYS } from '../../config';

export interface TokenBlacklistService {
  add(jti: string, ttlSeconds: number): Promise<void>;
  isBlacklisted(jti: string): Promise<boolean>;
}

export function createTokenBlacklistService(redis: Redis): TokenBlacklistService {
  return {
    async add(jti: string, ttlSeconds: number): Promise<void> {
      if (ttlSeconds > 0) {
        await redis.setex(REDIS_KEYS.tokenBlacklist(jti), ttlSeconds, '1');
      }
    },

    async isBlacklisted(jti: string): Promise<boolean> {
      const result = await redis.get(REDIS_KEYS.tokenBlacklist(jti));
      return result === '1';
    },
  };
}
