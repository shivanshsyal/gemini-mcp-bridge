let socket = null;

function connect() {
  console.log('Connecting to MCP Bridge Server...');
  socket = new WebSocket('ws://localhost:3000');

  socket.onopen = () => {
    console.log('Connected to MCP Bridge Server');
  };

  socket.onmessage = async (event) => {
    const data = JSON.parse(event.data);
    if (data.type === 'request' && data.action === 'ask_gemini') {
      try {
        console.log('Received request:', data.message);
        // Find the Gemini tab
        const tabs = await chrome.tabs.query({ url: "https://gemini.google.com/*" });
        if (tabs.length === 0) {
          throw new Error("No Gemini tab found. Please open gemini.google.com");
        }
        
        // Send message to content script
        const response = await chrome.tabs.sendMessage(tabs[0].id, {
          type: 'ask_gemini',
          message: data.message
        });

        // Send success back to server
        socket.send(JSON.stringify({
          type: 'response',
          id: data.id,
          result: response.result
        }));
      } catch (err) {
        console.error('Error forwarding request:', err);
        // Send error back to server
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({
            type: 'response',
            id: data.id,
            error: err.message || "Unknown error"
          }));
        }
      }
    }
  };

  socket.onclose = () => {
    console.log('Disconnected from MCP Bridge Server, retrying in 5s...');
    setTimeout(connect, 5000);
  };

  socket.onerror = (err) => {
    console.error('WebSocket error:', err);
    // Let onclose handle reconnection
  };
}

connect();
