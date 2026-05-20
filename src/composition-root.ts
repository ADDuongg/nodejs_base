import { loadEnv, Env } from "./config";
import { createLogger } from "./infrastructure/logger/pino.logger";
import {
  createPrismaClient,
  disconnectPrisma,
} from "./infrastructure/database/prisma.client";
import {
  createRedisClient,
  createRedisSubscriber,
  disconnectRedis,
} from "./infrastructure/redis/redis.client";
import { createCacheService } from "./infrastructure/redis/cache.service";
import { createTokenBlacklistService } from "./infrastructure/redis/token-blacklist.service";
import { createPubSubService } from "./infrastructure/redis/pubsub.service";
import { createMailService } from "./infrastructure/mail/mail.service";
import { createJwtService, JwtService } from "./infrastructure/jwt/jwt.service";
import {
  createQueueProducer,
  QueueProducer,
} from "./infrastructure/queue/queue.producer";
import { createAuthMiddleware } from "./middlewares/auth.middleware";
import { Logger } from "pino";
import Redis from "ioredis";
import { RequestHandler } from "express";

import { createAuthRepository } from "./modules/auth/auth.repository";
import { createAuthService } from "./modules/auth/auth.service";
import { createUsersRepository } from "./modules/users/users.repository";
import { createUsersService } from "./modules/users/users.service";
import { createToursRepository } from "./modules/tours/tours.repository";
import { createToursService } from "./modules/tours/tours.service";
import { createBookingsService } from "./modules/bookings/bookings.service";

export interface AppContext {
  config: Env;
  logger: Logger;
  prisma: ReturnType<typeof createPrismaClient>;
  redis: Redis;
  cache: ReturnType<typeof createCacheService>;
  tokenBlacklist: ReturnType<typeof createTokenBlacklistService>;
  pubsub: ReturnType<typeof createPubSubService>;
  mail: ReturnType<typeof createMailService>;
  jwtService: JwtService;
  queueProducer: QueueProducer;
  authMiddleware: RequestHandler;
  services: {
    auth: ReturnType<typeof createAuthService>;
    users: ReturnType<typeof createUsersService>;
    tours: ReturnType<typeof createToursService>;
    bookings: ReturnType<typeof createBookingsService>;
  };
}

export function buildAppContext(): AppContext {
  const config = loadEnv();
  const logger = createLogger(config);
  const prisma = createPrismaClient(logger);
  const redis = createRedisClient(config.REDIS_URL, logger);
  const redisSubscriber = createRedisSubscriber(config.REDIS_URL, logger);
  const cache = createCacheService(redis);
  const tokenBlacklist = createTokenBlacklistService(redis);
  const pubsub = createPubSubService(redis, redisSubscriber, logger);
  const mail = createMailService(logger);
  const jwtService = createJwtService(config);
  const queueProducer = createQueueProducer(redis);
  const authMiddleware = createAuthMiddleware(jwtService, tokenBlacklist);

  const authRepo = createAuthRepository(prisma);
  const authService = createAuthService({
    authRepo,
    jwtService,
    tokenBlacklist,
    config,
  });
  const usersService = createUsersService(createUsersRepository(prisma));
  const toursService = createToursService(
    createToursRepository(prisma),
    cache,
    config,
  );
  const bookingsService = createBookingsService(prisma, queueProducer, config);

  return {
    config,
    logger,
    prisma,
    redis,
    cache,
    tokenBlacklist,
    pubsub,
    mail,
    jwtService,
    queueProducer,
    authMiddleware,
    services: {
      auth: authService,
      users: usersService,
      tours: toursService,
      bookings: bookingsService,
    },
  };
}

export async function shutdownContext(ctx: AppContext): Promise<void> {
  ctx.logger.info("Shutting down application context...");
  await disconnectPrisma(ctx.prisma);
  await disconnectRedis(ctx.redis);
  ctx.logger.info("Shutdown complete");
}
