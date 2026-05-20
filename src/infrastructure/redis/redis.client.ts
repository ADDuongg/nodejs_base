import Redis from 'ioredis';
import { Logger } from 'pino';

export function createRedisClient(url: string, logger: Logger): Redis {
  const client = new Redis(url, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  });

  client.on('connect', () => logger.info('Redis connected'));
  client.on('error', (err) => logger.error({ err }, 'Redis error'));

  return client;
}

export function createRedisSubscriber(url: string, logger: Logger): Redis {
  const subscriber = new Redis(url, {
    maxRetriesPerRequest: null,
  });
  subscriber.on('connect', () => logger.info('Redis subscriber connected'));
  subscriber.on('error', (err) => logger.error({ err }, 'Redis subscriber error'));
  return subscriber;
}

export async function disconnectRedis(client: Redis): Promise<void> {
  await client.quit();
}
