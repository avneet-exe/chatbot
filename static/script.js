const chatHistory = document.getElementById('chatHistory');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');

// Generate unique conversation ID for this session
const conversationId = 'session_' + Date.now();

// Send message on button click
sendButton.addEventListener('click', sendMessage);

// Send message on Enter key
messageInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

async function sendMessage() {
  const message = messageInput.value.trim();
  
  if (!message) return;

  // Add user message to chat
  addMessage(message, 'user');
  messageInput.value = '';
  sendButton.disabled = true;

  // Show loading indicator
  const loadingDiv = document.createElement('div');
  loadingDiv.className = 'message assistant';
  loadingDiv.id = 'loading-indicator';
  loadingDiv.innerHTML = '<div class="message-content"><div class="loading"></div></div>';
  chatHistory.appendChild(loadingDiv);
  chatHistory.scrollTop = chatHistory.scrollHeight;

  try {
    // Send to backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: message,
        conversation_id: conversationId
      })
    });

    // Remove loading indicator
    loadingDiv.remove();

    if (response.ok) {
      const data = await response.json();
      addMessage(data.response, 'assistant');
    } else {
      const error = await response.json();
      addMessage('Sorry, there was an error: ' + (error.error || 'Unknown error'), 'assistant');
    }
  } catch (error) {
    loadingDiv.remove();
    addMessage('Sorry, I encountered an error. Please try again.', 'assistant');
    console.error('Error:', error);
  } finally {
    sendButton.disabled = false;
    messageInput.focus();
  }
}

function addMessage(text, role) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;
  
  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';
  contentDiv.textContent = text;
  
  messageDiv.appendChild(contentDiv);
  chatHistory.appendChild(messageDiv);
  
  // Auto-scroll to bottom
  chatHistory.scrollTop = chatHistory.scrollHeight;
}
