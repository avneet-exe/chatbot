# JIRA Task Creator Chatbot

A simple AI-powered chatbot that converts natural language input into JIRA tasks using OpenAI and Flask.

## Overview

This project creates a chatbot that:
- Takes user input like *"Create a JIRA task for John Smith to review the design"*
- Uses OpenAI's GPT to extract task details (assignee, summary, task type)
- Creates JIRA issues automatically
- Provides a React-based UI for easy interaction

## Tech Stack

- **Backend**: Python Flask with OpenAI integration
- **Frontend**: React 18 (via CDN with Babel)
- **JIRA Integration**: Jira Python client
- **API**: RESTful with CORS support

## Features

✅ Natural language to JIRA task conversion  
✅ Extract assignee, task summary, and task type  
✅ Real-time chat interface  
✅ Works with or without JIRA connection (parses tasks locally)  
✅ Minimal dependencies, easy to set up  

## Setup

### Prerequisites

- Python 3.7+
- pip
- OpenAI API key (free or paid)
- JIRA account (optional - for creating actual issues)

### Installation

1. **Clone and navigate to the project**
   ```bash
   cd chatbot
   ```

2. **Create a virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and add:
   - Your OpenAI API key
   - JIRA credentials (optional)

5. **Run the server**
   ```bash
   python app.py
   ```

6. **Open in browser**
   ```
   http://localhost:5000
   ```

## Usage

### Example Input

```
"Create a JIRA task for Avneet Sahi to Re-organize the backlog."
```

### Expected Output

The chatbot will:
1. Parse the input
2. Extract: Assignee: "Avneet Sahi", Summary: "Re-organize the backlog"
3. Create the JIRA issue (if JIRA is configured)
4. Display confirmation with issue key

## Environment Variables

Create a `.env` file based on `.env.example`:

```dotenv
# Required
OPENAI_API_KEY=sk-xxx...

# Optional (for JIRA integration)
JIRA_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_TOKEN=your-jira-api-token
JIRA_PROJECT=PROJ
```

### Getting Your JIRA Token

1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Create an API token
3. Use your email and token in `.env`

## API Endpoints

### `POST /api/chat`
Create a JIRA task from message

```json
{
  "message": "Create a task for John to review code",
  "conversation_id": "session_123"
}
```

Response:
```json
{
  "success": true,
  "message": "✅ JIRA task created! Issue: PROJ-123",
  "task_data": {
    "assignee": "John",
    "summary": "review code",
    "task_type": "Task"
  }
}
```

### `POST /api/clear`
Clear conversation history

### `GET /api/health`
Check system health and JIRA connection status