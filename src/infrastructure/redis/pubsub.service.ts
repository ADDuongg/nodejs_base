import Redis from 'ioredis';
import { Logger } from 'pino';

export interface PubSubService {
  publish(channel: string, message: unknown): Promise<void>;
  subscribe(channel: string, handler: (message: string) => void): Promise<void>;
  unsubscribe(channel: string): Promise<void>;
}

export function createPubSubService(
  publisher: Redis,
  subscriber: Redis,
  logger: Logger,
): PubSubService {
  const handlers = new Map<string, (message: string) => void>();

  subscriber.on('message', (channel, message) => {
    const handler = handlers.get(channel);
    if (handler) handler(message);
  });

  return {
    async publish(channel: string, message: unknown): Promise<void> {
      await publisher.publish(channel, JSON.stringify(message));
    },

    async subscribe(channel: string, handler: (message: string) => void): Promise<void> {
      if (!handlers.has(channel)) {
        await subscriber.subscribe(channel);
        handlers.set(channel, handler);
        logger.info({ channel }, 'Subscribed to Redis channel');
      } else {
        handlers.set(channel, handler);
      }
    },

    async unsubscribe(channel: string): Promise<void> {
      handlers.delete(channel);
      await subscriber.unsubscribe(channel);
    },
  };
}
