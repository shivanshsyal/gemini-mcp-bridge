export const TOOL_DEFINITIONS = [
  {
    name: "ask_gemini",
    description: "Ask a question to Gemini and get the response. This tool sends a message to the active Gemini chat.",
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
  {
    name: "start_new_chat",
    description: "Start a new conversation with Gemini, clearing the current context.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "list_chats",
    description: "List recent chats from the sidebar history.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "select_chat",
    description: "Select a specific chat from the recent history by title or index.",
    inputSchema: {
      type: "object",
      properties: {
        chatTitle: {
          type: "string",
          description: "The exact title of the chat to select (case-insensitive partial match allowed)",
        },
      },
      required: ["chatTitle"],
    },
  },
];
