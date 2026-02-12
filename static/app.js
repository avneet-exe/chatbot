const { useState, useEffect, useRef } = React;

function JiraChatbot() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: '👋 Hi! I\'m your JIRA task creator. Tell me what task you\'d like to create.\n\nExample: "Create a JIRA task for John Smith to review the design."'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId] = useState('session_' + Date.now());
  const chatEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = {
      id: messages.length + 1,
      role: 'user',
      content: input
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input,
          conversation_id: conversationId
        })
      });

      const data = await response.json();
      
      const assistantMessage = {
        id: messages.length + 2,
        role: 'assistant',
        content: data.message || data.error || 'Something went wrong',
        taskData: data.task_data
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage = {
        id: messages.length + 2,
        role: 'assistant',
        content: '❌ Error: ' + error.message
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = async () => {
    try {
      await fetch('/api/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversation_id: conversationId })
      });
      setMessages([
        {
          id: 1,
          role: 'assistant',
          content: '👋 Hi! I\'m your JIRA task creator. Tell me what task you\'d like to create.\n\nExample: "Create a JIRA task for John Smith to review the design."'
        }
      ]);
    } catch (error) {
      console.error('Error clearing chat:', error);
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>JIRA Task Creator</h1>
        <p>Convert your ideas into JIRA tasks instantly</p>
      </div>

      <div className="chat-history">
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.role}`}>
            <div className="message-content">
              {msg.content}
              {msg.taskData && (
                <div className="task-data">
                  <strong>Extracted Details:</strong>
                  <ul>
                    <li><strong>Assignee:</strong> {msg.taskData.assignee || 'Unassigned'}</li>
                    <li><strong>Summary:</strong> {msg.taskData.summary}</li>
                    <li><strong>Type:</strong> {msg.taskData.task_type}</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <div className="message-content">
              <div className="loading">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type your task request here..."
          disabled={loading}
          autoFocus
        />
        <button onClick={sendMessage} disabled={loading}>
          {loading ? 'Creating...' : 'Send'}
        </button>
        <button onClick={clearChat} className="clear-btn">
          Clear
        </button>
      </div>
    </div>
  );
}

// Render the app
ReactDOM.render(<JiraChatbot />, document.getElementById('root'));
