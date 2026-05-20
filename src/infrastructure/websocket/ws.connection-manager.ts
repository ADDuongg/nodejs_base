import { WebSocket } from 'ws';

export class WsConnectionManager {
  private readonly connections = new Map<string, Set<WebSocket>>();

  add(userId: string, ws: WebSocket): void {
    if (!this.connections.has(userId)) {
      this.connections.set(userId, new Set());
    }
    this.connections.get(userId)!.add(ws);

    ws.on('close', () => this.remove(userId, ws));
  }

  remove(userId: string, ws: WebSocket): void {
    const set = this.connections.get(userId);
    if (!set) return;
    set.delete(ws);
    if (set.size === 0) this.connections.delete(userId);
  }

  sendToUser(userId: string, payload: unknown): void {
    const set = this.connections.get(userId);
    if (!set) return;
    const data = JSON.stringify(payload);
    for (const ws of set) {
      if (ws.readyState === ws.OPEN) {
        ws.send(data);
      }
    }
  }

  getConnectionCount(): number {
    let count = 0;
    for (const set of this.connections.values()) {
      count += set.size;
    }
    return count;
  }
}
