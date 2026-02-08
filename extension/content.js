// extension/content.js
console.log('Gemini MCP Bridge Content Script Loaded');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'ask_gemini') {
    (async () => {
      try {
        console.log('Received ask_gemini:', request.message);
        const result = await askGemini(request.message);
        sendResponse({ result });
      } catch (err) {
        console.error('Error asking Gemini:', err);
        sendResponse({ error: err.message });
      }
    })();
    return true; // Keep channel open
  }
});

async function askGemini(prompt) {
  // 1. Find Input
  // Try multiple selectors
  const inputBox = await waitForSelector('div[contenteditable="true"], textarea, .ql-editor');
  if (!inputBox) throw new Error("Input box not found");

  // 2. Clear existing text (optional but safer)
  // Check if it's a div or textarea
  if (inputBox.tagName === 'TEXTAREA') {
    inputBox.value = '';
  } else {
    inputBox.innerHTML = '';
  }

  // 3. Type text
  inputBox.focus();
  document.execCommand('insertText', false, prompt);
  
  // Dispatch events to ensure React/framework picks it up
  inputBox.dispatchEvent(new Event('input', { bubbles: true }));
  inputBox.dispatchEvent(new Event('change', { bubbles: true }));

  await new Promise(r => setTimeout(r, 500)); // Wait for UI update

  // 4. Click Send
  const sendButton = document.querySelector('button[aria-label="Send message"], button[aria-label="Send"]');
  if (!sendButton) throw new Error("Send button not found");
  
  // Get current message count to detect new one
  const initialCount = document.querySelectorAll('model-response, .message-content, .response-container').length;
  
  sendButton.click();

  // 5. Wait for Response
  return await waitForNewResponse(initialCount);
}

function waitForSelector(selector, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const interval = setInterval(() => {
      const el = document.querySelector(selector);
      if (el) {
        clearInterval(interval);
        resolve(el);
      }
      if (Date.now() - start > timeout) {
        clearInterval(interval);
        // Try to find *any* input to help debug
        const anyInput = document.querySelector('input, textarea, [contenteditable]');
        if (anyInput) {
             console.log("Found alternative input:", anyInput);
             clearInterval(interval);
             resolve(anyInput); // Fallback
        } else {
             reject(new Error(`Timeout waiting for selector: ${selector}`));
        }
      }
    }, 100);
  });
}

function waitForNewResponse(initialCount) {
  return new Promise((resolve, reject) => {
    let stableCount = 0;
    let lastText = "";
    const startTime = Date.now();

    const interval = setInterval(() => {
      // Find all response elements.
      const responses = document.querySelectorAll('model-response, .message-content, .response-container');
      
      // If we found more responses than before, or if initial count was 0 and we found 1
      if (responses.length > initialCount || (initialCount === 0 && responses.length > 0)) {
        // New response appeared
        const lastResponse = responses[responses.length - 1];
        const currentText = lastResponse.innerText;

        // Check for stability (streaming finished)
        // Heuristic: text length stable for 1.5s
        if (currentText.length > 0 && currentText === lastText) {
          stableCount++;
          if (stableCount > 3) { // 3 * 500ms = 1.5s
            clearInterval(interval);
            resolve(currentText);
          }
        } else {
          stableCount = 0;
          lastText = currentText;
        }
      }

      if (Date.now() - startTime > 60000) { // 60s timeout
        clearInterval(interval);
        reject(new Error("Timeout waiting for Gemini response"));
      }
    }, 500);
  });
}
