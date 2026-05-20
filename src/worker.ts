import 'dotenv/config';
import { buildAppContext, shutdownContext } from './composition-root';
import { createQueueWorkers } from './infrastructure/queue/workers';

async function bootstrap(): Promise<void> {
  const ctx = buildAppContext();
  ctx.logger.info('Starting BullMQ workers...');

  const workers = createQueueWorkers(ctx);

  const shutdown = async () => {
    ctx.logger.info('Closing workers...');
    await Promise.all(workers.map((w) => w.close()));
    await shutdownContext(ctx);
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  ctx.logger.info({ count: workers.length }, 'Workers running');
}

bootstrap().catch((err) => {
  console.error('Failed to start worker:', err);
  process.exit(1);
});
