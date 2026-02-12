import os
import json
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
from openai import OpenAI
import jira

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Initialize OpenAI client
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# JIRA Configuration
JIRA_URL = os.getenv("JIRA_URL")
JIRA_EMAIL = os.getenv("JIRA_EMAIL")
JIRA_TOKEN = os.getenv("JIRA_TOKEN")
JIRA_PROJECT = os.getenv("JIRA_PROJECT", "PROJ")

# Initialize JIRA client
try:
    jira_client = jira.JIRA(
        server=JIRA_URL,
        basic_auth=(JIRA_EMAIL, JIRA_TOKEN)
    )
except Exception as e:
    jira_client = None
    print(f"Warning: Could not initialize JIRA client: {e}")

# System prompt for JIRA task creation
SYSTEM_PROMPT = """You are a JIRA task creation assistant. Your job is to extract information from user input and create JIRA tasks.

When a user provides input like:
"Create a JIRA task for Avneet Sahi to Re-organize the backlog."

Extract and return JSON with these fields:
{
  "assignee": "Avneet Sahi",
  "summary": "Re-organize the backlog",
  "description": "Task created from user request",
  "task_type": "Task"
}

Return ONLY valid JSON. If the input doesn't contain enough information to create a task, respond with:
{"error": "Please provide more details about the task (who, what, etc.)"}
"""

# In-memory conversation storage (for MVP - replace with database later)
conversations = {}


@app.route("/", methods=["GET"])
def index():
    """Serve the main chatbot page"""
    return send_from_directory('static', 'index.html')


@app.route("/<path:path>", methods=["GET"])
def serve_static(path):
    """Serve static files"""
    return send_from_directory('static', path)


@app.route("/api/chat", methods=["POST"])
def chat():
    """Create JIRA task from user input"""
    try:
        data = request.get_json()
        user_message = data.get("message", "").strip()
        conversation_id = data.get("conversation_id", "default")

        if not user_message:
            return {"error": "Message cannot be empty"}, 400

        # Initialize conversation history if new
        if conversation_id not in conversations:
            conversations[conversation_id] = []

        # Add user message to history
        conversations[conversation_id].append({
            "role": "user",
            "content": user_message
        })

        # Create messages for API call (with system prompt)
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        messages.append({"role": "user", "content": user_message})

        # Call OpenAI API to extract task details
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=messages,
            temperature=0.3,
            max_tokens=200
        )

        response_text = response.choices[0].message.content

        # Parse the response as JSON
        try:
            task_data = json.loads(response_text)
        except json.JSONDecodeError:
            return {
                "success": False,
                "message": "Could not parse task details. Please provide clearer instructions.",
                "conversation_id": conversation_id
            }, 200

        # Check for errors in parsed response
        if "error" in task_data:
            return {
                "success": False,
                "message": task_data["error"],
                "conversation_id": conversation_id
            }, 200

        # Create JIRA task if jira_client is available
        task_result = "Task details extracted, but JIRA integration not configured."
        if jira_client:
            try:
                issue_dict = {
                    'project': {'key': JIRA_PROJECT},
                    'summary': task_data.get('summary', 'New Task'),
                    'description': task_data.get('description', ''),
                    'issuetype': {'name': task_data.get('task_type', 'Task')}
                }

                # Add assignee if provided
                if task_data.get('assignee'):
                    issue_dict['assignee'] = {'name': task_data['assignee']}

                created_issue = jira_client.create_issue(**issue_dict)
                task_result = f"✅ JIRA task created successfully! Issue: {created_issue.key}"
            except Exception as e:
                task_result = f"❌ Error creating JIRA task: {str(e)}"

        # Add assistant response to history
        conversations[conversation_id].append({
            "role": "assistant",
            "content": task_result
        })

        return {
            "success": True,
            "message": task_result,
            "task_data": task_data,
            "conversation_id": conversation_id
        }, 200

    except Exception as e:
        return {"error": f"Error processing request: {str(e)}"}, 500


@app.route("/api/clear", methods=["POST"])
def clear_conversation():
    """Clear conversation history"""
    try:
        data = request.get_json()
        conversation_id = data.get("conversation_id", "default")
        
        if conversation_id in conversations:
            del conversations[conversation_id]
        
        return {"status": "Conversation cleared"}, 200
    except Exception as e:
        return {"error": str(e)}, 500


@app.route("/api/health", methods=["GET"])
def health():
    """Health check for JIRA integration"""
    jira_status = "connected" if jira_client else "not configured"
    return {
        "status": "running",
        "jira": jira_status,
        "openai": "configured" if os.getenv("OPENAI_API_KEY") else "not configured"
    }, 200


if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", 5000))
    app.run(debug=True, port=port)
