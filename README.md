# Gemini MCP Bridge

This project exposes Google's Gemini (running in your browser at `gemini.google.com`) as an MCP (Model Context Protocol) tool. This allows you to use Gemini from MCP-compliant applications like Claude Desktop or Cursor.

## Architecture

1.  **Browser Extension**: Runs in Chrome, automates the Gemini web interface (types prompts, reads responses).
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

## Usage

Once configured:
1.  Restart Claude Desktop.
2.  You should see a new tool available (e.g., `ask_gemini`).
3.  Ask Claude: "Ask Gemini to write a poem about rust."
4.  The extension will automate the Gemini tab and return the response to Claude.

## Troubleshooting

-   **"No Gemini extension connected"**: Ensure the Chrome extension is loaded and you have `gemini.google.com` open. The extension connects to the local server (port 3000) automatically.
-   **Timeout**: If Gemini takes too long to respond, the tool might timeout (currently set to 60s).
-   **Selectors**: If Google changes the CSS classes on `gemini.google.com`, the content script might fail to find the input box or response. Check the console logs in the extension for errors.
