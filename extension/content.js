// extension/content.js
console.log('Gemini MCP Bridge Content Script Loaded');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  (async () => {
    try {
      if (request.type === 'ask_gemini') {
        console.log('Received ask_gemini:', request.message);
        const result = await askGemini(request.message);
        sendResponse({ result });
      } else if (request.type === 'start_new_chat') {
        console.log('Received start_new_chat');
        const result = await startNewChat();
        sendResponse({ result });
      } else if (request.type === 'list_chats') {
        console.log('Received list_chats');
        const result = await listChats();
        sendResponse({ result });
      } else if (request.type === 'select_chat') {
        console.log('Received select_chat:', request.chatTitle);
        const result = await selectChat(request.chatTitle);
        sendResponse({ result });
      }
    } catch (err) {
      console.error(`Error handling ${request.type}:`, err);
      sendResponse({ error: err.message });
    }
  })();
  return true; // Keep channel open
});

async function startNewChat() {
  // Try finding "New chat" button
  // Selectors: button[aria-label="New chat"], span with text "New chat"
  const newChatBtn = await waitForElement(() => {
    const buttons = Array.from(document.querySelectorAll('button, div[role="button"], span[role="button"]'));
    return buttons.find(b =>
      b.ariaLabel?.toLowerCase().includes('new chat') ||
      b.innerText?.toLowerCase() === 'new chat' ||
      b.innerText?.toLowerCase() === 'new conversation'
    );
  }, 5000, "New Chat button");

  if (newChatBtn) {
    newChatBtn.click();
    await new Promise(r => setTimeout(r, 1000)); // Wait for transition
    return "New chat started";
  }
  throw new Error("Could not find 'New chat' button");
}

async function listChats() {
  // This is tricky without exact selectors. We look for the sidebar.
  // Sidebar usually contains a list of links or buttons.
  // We'll try to find a container with many links.

  const chats = [];
  const sidebarLinks = document.querySelectorAll('nav a, div[role="navigation"] a, div[role="navigation"] button');

  sidebarLinks.forEach(link => {
    const title = link.innerText || link.ariaLabel || link.title;
    if (title && title.length > 0 && !title.toLowerCase().includes('new chat') && !title.toLowerCase().includes('help')) {
      chats.push(title.trim());
    }
  });

  // Filter duplicates
  const uniqueChats = [...new Set(chats)];
  return uniqueChats;
}

async function selectChat(chatTitle) {
  const sidebarLinks = Array.from(document.querySelectorAll('nav a, div[role="navigation"] a, div[role="navigation"] button'));

  const target = sidebarLinks.find(link => {
    const title = link.innerText || link.ariaLabel || link.title;
    return title && title.toLowerCase().includes(chatTitle.toLowerCase());
  });

  if (target) {
    target.click();
    await new Promise(r => setTimeout(r, 2000)); // Wait for load
    return `Switched to chat: ${chatTitle}`;
  }
  throw new Error(`Chat with title "${chatTitle}" not found`);
}

async function askGemini(prompt) {
  // 1. Find Input
  const inputBox = await waitForSelector('div[contenteditable="true"], textarea, .ql-editor');
  if (!inputBox) throw new Error("Input box not found");

  // 2. Clear existing text
  if (inputBox.tagName === 'TEXTAREA') {
    inputBox.value = '';
  } else {
    inputBox.innerHTML = '';
  }

  // 3. Type text
  inputBox.focus();
  document.execCommand('insertText', false, prompt);
  
  // Dispatch events
  inputBox.dispatchEvent(new Event('input', { bubbles: true }));
  inputBox.dispatchEvent(new Event('change', { bubbles: true }));

  await new Promise(r => setTimeout(r, 500)); // Wait for UI update

  // 4. Click Send
  const sendButton = await waitForElement(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    return buttons.find(b => b.ariaLabel === "Send message" || b.ariaLabel === "Send");
  }, 2000, "Send button");

  if (!sendButton) throw new Error("Send button not found");
  
  const initialCount = document.querySelectorAll('model-response, .message-content, .response-container').length;
  sendButton.click();

  // 5. Wait for Response
  return await waitForNewResponse(initialCount);
}

// Generic waiter
function waitForSelector(selector, timeout = 10000) {
  return waitForElement(() => document.querySelector(selector), timeout, selector);
}

function waitForElement(finder, timeout = 10000, name = "Element") {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const interval = setInterval(() => {
      const el = finder();
      if (el) {
        clearInterval(interval);
        resolve(el);
      }
      if (Date.now() - start > timeout) {
        clearInterval(interval);
        reject(new Error(`Timeout waiting for ${name}`));
      }
    }, 200);
  });
}

function waitForNewResponse(initialCount) {
  return new Promise((resolve, reject) => {
    let stableCount = 0;
    let lastText = "";
    const startTime = Date.now();

    const interval = setInterval(() => {
      const responses = document.querySelectorAll('model-response, .message-content, .response-container');
      
      if (responses.length > initialCount || (initialCount === 0 && responses.length > 0)) {
        const lastResponse = responses[responses.length - 1];
        // Look for the text content within the response container
        // Sometimes it's in a shadow root or nested div
        const currentText = lastResponse.innerText;

        if (currentText && currentText.length > 0 && currentText === lastText) {
          stableCount++;
          if (stableCount > 3) { // 1.5s stability
            clearInterval(interval);
            resolve(currentText);
          }
        } else {
          stableCount = 0;
          lastText = currentText || "";
        }
      }

      if (Date.now() - startTime > 60000) {
        clearInterval(interval);
        reject(new Error("Timeout waiting for Gemini response"));
      }
    }, 500);
  });
}
