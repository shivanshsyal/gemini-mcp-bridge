# Gemini MCP Bridge

This project exposes Google's Gemini (running in your browser at `gemini.google.com`) as a full-featured MCP (Model Context Protocol) server. This allows you to use Gemini from MCP-compliant applications like Claude Desktop or Cursor, enabling your AI agent to research, chat, and manage conversations directly with Gemini.

This implementation is inspired by the [NotebookLM MCP](https://github.com/PleasePrompto/notebooklm-mcp), bringing similar capabilities to the standard Gemini interface.

## Architecture

1.  **Browser Extension**: Runs in Chrome, automates the Gemini web interface (typing prompts, reading responses, managing chats).
2.  **Local Bridge Server**: A Node.js server that speaks MCP (over Stdio) to your client application and communicates with the Browser Extension via WebSocket.

## Setup

### 1. Build the Server

The server acts as the bridge.

```bash
cd server
npm install
npm run build
```

### 2. Load the Chrome Extension

1.  Open Chrome and navigate to `chrome://extensions`.
2.  Enable "Developer mode" (top right).
3.  Click "Load unpacked".
4.  Select the `extension` folder from this project.
5.  **Important**: Open [gemini.google.com](https://gemini.google.com) and log in. The extension needs this tab to be open to work.

### 3. Configure your MCP Client

#### Claude Desktop

Edit your `claude_desktop_config.json` (usually in `~/Library/Application Support/Claude/` on macOS or `%APPDATA%\Claude\` on Windows).

Add the following entry:

```json
{
  "mcpServers": {
    "gemini-bridge": {
      "command": "node",
      "args": ["/absolute/path/to/gemini-mcp-bridge/server/dist/index.js"]
    }
  }
}
```

Replace `/absolute/path/to/gemini-mcp-bridge/server/dist/index.js` with the full path to the built `index.js` file.

## Available Tools

The following tools are exposed to your MCP client:

-   `ask_gemini`: Send a message to the active Gemini chat and get the response.
-   `start_new_chat`: Start a fresh conversation, clearing the current context.
-   `list_chats`: List recent chats from the sidebar history.
-   `select_chat`: Switch to a specific chat by title (partial match supported).

## Usage Examples

Once configured, you can ask Claude or Cursor to perform actions like:

-   "Ask Gemini to explain quantum computing."
-   "Start a new chat with Gemini about Python best practices."
-   "List my recent Gemini chats."
-   "Switch to the chat about 'React Components' and ask for more examples."

## Troubleshooting

-   **"No Gemini extension connected"**: Ensure the Chrome extension is loaded and you have `gemini.google.com` open. The extension connects to the local server (port 3000) automatically.
-   **Timeout**: If Gemini takes too long to respond, the tool might timeout (currently set to 60s).
-   **Selectors**: If Google changes the DOM structure on `gemini.google.com`, the content script might fail to find elements. Check the console logs in the extension (Inspector) for errors.
