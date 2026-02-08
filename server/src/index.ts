import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { WebSocketServer, WebSocket } from "ws";
import { z } from "zod";

// Initialize MCP Server
const server = new Server(
  {
    name: "gemini-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// WebSocket Server
const wss = new WebSocketServer({ port: 3000 });
let activeConnection: WebSocket | null = null;

wss.on("connection", (ws) => {
  console.error("Extension connected");
  activeConnection = ws;

  ws.on("message", (data) => {
    try {
      const message = JSON.parse(data.toString());
      // Handle response from extension
      if (message.type === "response" && pendingRequests.has(message.id)) {
        const { resolve, reject } = pendingRequests.get(message.id)!;
        if (message.error) {
          reject(new Error(message.error));
        } else {
          resolve(message.result);
        }
        pendingRequests.delete(message.id);
      }
    } catch (err) {
      console.error("Error processing message from extension:", err);
    }
  });

  ws.on("close", () => {
    console.error("Extension disconnected");
    if (activeConnection === ws) {
      activeConnection = null;
    }
  });
});

// Pending requests map
const pendingRequests = new Map<
  string,
  { resolve: (value: any) => void; reject: (reason?: any) => void }
>();

// List Tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "ask_gemini",
        description: "Ask a question to Gemini in the browser and get the response.",
        inputSchema: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description: "The message to send to Gemini",
            },
          },
          required: ["message"],
        },
      },
    ],
  };
});

// Call Tool
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "ask_gemini") {
    if (!activeConnection) {
      throw new Error("No Gemini extension connected");
    }

    const message = (request.params.arguments as { message: string }).message;
    const id = Math.random().toString(36).substring(7);

    return new Promise((resolve, reject) => {
      // Set timeout
      const timeout = setTimeout(() => {
        pendingRequests.delete(id);
        reject(new Error("Timeout waiting for Gemini response"));
      }, 60000); // 60s timeout

      pendingRequests.set(id, {
        resolve: (result: string) => {
          clearTimeout(timeout);
          resolve({
            content: [{ type: "text", text: result }],
          });
        },
        reject: (err: Error) => {
          clearTimeout(timeout);
          reject(err);
        },
      });

      // Send to extension
      activeConnection!.send(
        JSON.stringify({
          type: "request",
          id,
          action: "ask_gemini",
          message,
        })
      );
    });
  }
  throw new Error("Tool not found");
});

// Start server
async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Gemini MCP Server running on stdio");
}

run().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
