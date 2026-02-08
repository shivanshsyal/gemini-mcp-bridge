let socket = null;

function connect() {
  console.log('Connecting to MCP Bridge Server...');
  socket = new WebSocket('ws://localhost:3000');

  socket.onopen = () => {
    console.log('Connected to MCP Bridge Server');
  };

  socket.onmessage = async (event) => {
    let data;
    try {
      data = JSON.parse(event.data);
    } catch (e) {
      console.error('Failed to parse message:', event.data);
      return;
    }

    if (data.type === 'request') {
      try {
        console.log(`Received request: ${data.action}`, data);

        // Find the Gemini tab
        const tabs = await chrome.tabs.query({ url: "https://gemini.google.com/*" });
        if (tabs.length === 0) {
          throw new Error("No Gemini tab found. Please open gemini.google.com");
        }
        
        const activeTab = tabs[0];

        // Forward the request to the content script
        // We map 'action' to 'type' for the content script
        const contentPayload = {
          type: data.action,
          ...data
        };

        console.log('Forwarding to content script:', contentPayload);

        const response = await chrome.tabs.sendMessage(activeTab.id, contentPayload);

        console.log('Received response from content script:', response);

        if (response && response.error) {
           throw new Error(response.error);
        }

        // Send success back to server
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({
            type: 'response',
            id: data.id,
            result: response ? response.result : null
          }));
        }
      } catch (err) {
        console.error('Error processing request:', err);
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

// Start connection
connect();
