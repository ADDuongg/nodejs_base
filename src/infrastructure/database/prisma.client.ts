import { PrismaClient } from '../../lib/prisma';
import { Logger } from 'pino';

export type { PrismaClient };

export function createPrismaClient(logger: Logger): PrismaClient {
  const prisma = new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? [{ emit: 'event', level: 'query' }]
        : [{ emit: 'stdout', level: 'error' }],
  });

  if (process.env.NODE_ENV === 'development') {
    prisma.$on('query' as never, (e: { query: string; duration: number }) => {
      logger.debug({ query: e.query, duration: e.duration }, 'prisma query');
    });
  }

  return prisma;
}

export async function disconnectPrisma(prisma: PrismaClient): Promise<void> {
  await prisma.$disconnect();
}
