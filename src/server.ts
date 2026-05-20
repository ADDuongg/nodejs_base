import http from "http";
import { Express } from "express";
import { AppContext } from "./composition-root";
import { createWsServer } from "./infrastructure/websocket/ws.server";

export interface HttpServer {
  server: http.Server;
  close: () => Promise<void>;
}

export function createHttpServer(app: Express, ctx: AppContext): HttpServer {
  const server = http.createServer(app);

  if (ctx.config.PROCESS_TYPE === "api") {
    createWsServer(server, ctx);
  }

  return {
    server,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

export function setupGracefulShutdown(
  httpServer: HttpServer,
  ctx: AppContext,
  shutdown: (ctx: AppContext) => Promise<void>,
): void {
  const signals: NodeJS.Signals[] = ["SIGTERM", "SIGINT"];

  for (const signal of signals) {
    process.on(signal, async () => {
      ctx.logger.info({ signal }, "Received shutdown signal");
      try {
        await httpServer.close();
        await shutdown(ctx);
        process.exit(0);
      } catch (err) {
        ctx.logger.error({ err }, "Error during shutdown");
        process.exit(1);
      }
    });
  }
}
