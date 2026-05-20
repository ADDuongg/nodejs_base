import { Logger } from 'pino';
import { PubSubService } from '../redis/pubsub.service';
import { REDIS_CHANNELS } from '../../config';
import { WsConnectionManager } from './ws.connection-manager';

export interface WsNotificationMessage {
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export function createWsRedisBridge(
  pubsub: PubSubService,
  connectionManager: WsConnectionManager,
  logger: Logger,
): void {
  void pubsub.subscribe(REDIS_CHANNELS.notifications, (raw) => {
    try {
      const payload = JSON.parse(raw) as WsNotificationMessage;
      connectionManager.sendToUser(payload.userId, {
        event: 'notification',
        data: payload,
      });
    } catch (err) {
      logger.error({ err, raw }, 'Failed to process WS Redis message');
    }
  });

  logger.info({ channel: REDIS_CHANNELS.notifications }, 'WS Redis bridge active');
}
