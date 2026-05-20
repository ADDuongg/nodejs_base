import 'dotenv/config';
import { buildAppContext, shutdownContext } from './composition-root';
import { createApp } from './app';
import { createHttpServer, setupGracefulShutdown } from './server';

async function bootstrap(): Promise<void> {
  const ctx = buildAppContext();
  const app = createApp(ctx);
  const { server, close } = createHttpServer(app, ctx);

  setupGracefulShutdown({ server, close }, ctx, shutdownContext);

  server.listen(ctx.config.PORT, () => {
    ctx.logger.info(
      {
        port: ctx.config.PORT,
        env: ctx.config.NODE_ENV,
        apiPrefix: ctx.config.API_PREFIX,
      },
      'API server started',
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start API:', err);
  process.exit(1);
});
