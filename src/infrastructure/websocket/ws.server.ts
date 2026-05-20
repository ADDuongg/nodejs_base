import http from "http";
import { WebSocketServer } from "ws";
import jwt from "jsonwebtoken";
import { AppContext } from "../../composition-root";
import { AccessTokenPayload } from "../../common/types/jwt";
import { WsConnectionManager } from "./ws.connection-manager";
import { createWsRedisBridge } from "./ws.redis-bridge";

const connectionManager = new WsConnectionManager();

export function createWsServer(
  server: http.Server,
  ctx: AppContext,
): WebSocketServer {
  const wss = new WebSocketServer({
    server,
    path: ctx.config.WS_PATH,
  });

  createWsRedisBridge(ctx.pubsub, connectionManager, ctx.logger);

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url ?? "", `http://${req.headers.host}`);
    const token = url.searchParams.get("token");

    if (!token) {
      ws.close(4001, "Missing token");
      return;
    }

    try {
      const payload = jwt.verify(
        token,
        ctx.config.JWT_ACCESS_SECRET,
      ) as AccessTokenPayload;
      if (payload.type !== "access") {
        ws.close(4003, "Invalid token type");
        return;
      }
      connectionManager.add(payload.sub, ws);
      ws.send(JSON.stringify({ event: "connected", userId: payload.sub }));

      ws.on("message", (data) => {
        ctx.logger.debug(
          { userId: payload.sub, data: data.toString() },
          "WS message",
        );
      });
    } catch {
      ws.close(4002, "Invalid token");
    }
  });

  ctx.logger.info({ path: ctx.config.WS_PATH }, "WebSocket server attached");
  return wss;
}

export function getWsConnectionManager(): WsConnectionManager {
  return connectionManager;
}
