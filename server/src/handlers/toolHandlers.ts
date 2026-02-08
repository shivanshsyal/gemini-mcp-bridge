import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { WebSocketManager } from "../managers/WebSocketManager.js";

export class ToolHandler {
  constructor(private wsManager: WebSocketManager) {}

  async handleToolCall(name: string, args: any) {
    switch (name) {
      case "ask_gemini":
        return this.wsManager.sendRequest("ask_gemini", args);
      case "start_new_chat":
        return this.wsManager.sendRequest("start_new_chat", {});
      case "list_chats":
        return this.wsManager.sendRequest("list_chats", {});
      case "select_chat":
        return this.wsManager.sendRequest("select_chat", args);
      default:
        throw new Error(`Tool ${name} not found`);
    }
  }
}
