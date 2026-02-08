import { WebSocketServer, WebSocket } from "ws";

type MessageHandler = (message: any) => void;

export class WebSocketManager {
  private wss: WebSocketServer;
  private activeConnection: WebSocket | null = null;
  private pendingRequests: Map<string, { resolve: (value: any) => void; reject: (reason?: any) => void }> = new Map();

  constructor(port: number) {
    this.wss = new WebSocketServer({ port });
    this.setupListeners();
  }

  private setupListeners() {
    this.wss.on("connection", (ws) => {
      console.error("Extension connected");
      this.activeConnection = ws;

      ws.on("message", (data) => {
        try {
          const message = JSON.parse(data.toString());
          if (message.type === "response" && this.pendingRequests.has(message.id)) {
            const { resolve, reject } = this.pendingRequests.get(message.id)!;
            if (message.error) {
              reject(new Error(message.error));
            } else {
              resolve(message.result);
            }
            this.pendingRequests.delete(message.id);
          }
        } catch (err) {
          console.error("Error processing message from extension:", err);
        }
      });

      ws.on("close", () => {
        console.error("Extension disconnected");
        if (this.activeConnection === ws) {
          this.activeConnection = null;
        }
      });
    });
  }

  public async sendRequest(action: string, payload: any, timeoutMs = 60000): Promise<any> {
    if (!this.activeConnection) {
      throw new Error("No Gemini extension connected");
    }

    const id = Math.random().toString(36).substring(7);

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error(`Timeout waiting for Gemini response for action: ${action}`));
      }, timeoutMs);

      this.pendingRequests.set(id, {
        resolve: (result) => {
          clearTimeout(timeout);
          resolve(result);
        },
        reject: (err) => {
          clearTimeout(timeout);
          reject(err);
        },
      });

      this.activeConnection!.send(
        JSON.stringify({
          type: "request",
          id,
          action,
          ...payload,
        })
      );
    });
  }
}
