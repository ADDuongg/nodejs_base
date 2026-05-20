import pino, { Logger } from 'pino';
import { Env } from '../../config';

export function createLogger(config: Env): Logger {
  const isDev = config.NODE_ENV === 'development';

  return pino({
    level: config.LOG_LEVEL,
    ...(isDev && {
      transport: {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:standard' },
      },
    }),
    base: { service: 'travel-booking-api' },
  });
}
