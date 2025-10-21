### Get all working directories

**GET** `/claude/projects/working-directories`

Get a list of all project working directories with metadata including path, short name, last activity date, and conversation count.

**Returns**:
```json
{
  "directories": [
    {
      "path": "/Users/shihua/Code/AIAgent/gpux",
      "shortname": "AIAgent/gpux",
      "lastDate": "2025-10-16T14:51:52Z",
      "conversationCount": 6
    },
    {
      "path": "/Users/shihua/Code/Rust-Project/frpx",
      "shortname": "Rust-Project/frpx",
      "lastDate": "2025-10-15T10:30:00Z",
      "conversationCount": 3
    }
  ]
}
```

**Response Fields**:
- `path` (string) - Full filesystem path to the project
- `shortname` (string) - Short name derived from last two path components (e.g., "AIAgent/gpux")
- `lastDate` (string) - ISO 8601 timestamp of most recent session activity
- `conversationCount` (number) - Total number of conversation sessions in the project

**Behavior**:
- Returns only projects where the path can be extracted from session JSONL files
- Sorted by most recent activity (newest first)
- Empty array if no projects found

**Example**:

```bash
curl http://localhost:8521/claude/projects/working-directories
```

### Create new execution session

**POST** `/sessions`

Create a new command execution session and stream output in real-time.

**Parameters**:
- Content-Type: `application/json` (preferred) or query parameters
- Body (JSON):
  - `prompt` (string, required) - Command prompt to execute
  - `project_path` (string, required) - Working directory for execution
  - `executor` (string, required) - Claude Code、Codex、Gemini、Qwen for execution the command
  - `model` (number, optional) - AI model for execution (GPT4、Claude 4、Gemini、Qwen、DeepSeek-R1)
  - `resume` (string, optional) - session_id to resume

**Returns**: `text/event-stream` (SSE)

**SSE Event Types**:
1. Session info: `{"type":"session_info","session_id":"...","from_line":0}`
2. Real-time output: `{"type":"output","line":<number>,"content":"..."}`
3. Completion:
   - Success: `{"type":"completion","success":true,"exit_code":0,"total_lines":<number>}`
   - Error: `{"type":"completion","success":false,"error":"...","total_lines":<number>}`

**Examples**:

```bash
# POST with JSON body (recommended)
curl -N -X POST "http://localhost:8521/sessions" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"hello","project_path":"/path/to/project"}'

# GET with query parameters (legacy support)
curl -N "http://localhost:8521/sessions?prompt=hello&project_path=/path/to/project"
```

### Reconnect to existing session

**GET** `/sessions/{session_id}`

Reconnect to an existing session and retrieve output from a specific line.

**Path Parameters**:
- `session_id` (string, required) - Session UUID

**Query Parameters**:
- `from_line` (number, optional, default: 0) - Start replaying from this line number

**Returns**: `text/event-stream` (SSE)

**Example**:

```bash
curl -N "http://localhost:8521/sessions/550e8400-e29b-41d4-a716-446655440000?from_line=0"
```

**Error**: Returns 404 JSON if session_id not found.

---


### List all sessions

**GET** `/claude/sessions`

List all sessions across all projects, sorted by time (newest first).

**Query Parameters**:
- `limit` (number, optional) - Maximum number of sessions to return
- `offset` (number, optional) - Number of sessions to skip (for pagination)
- `projectPath` (string, optional) - Filter sessions by project path

**Returns**:
```json
{
  "type": "sessions",
  "sessions": [
    {
      "id": "026f8ccd-168a-412f-a206-b1c898ada18b",
      "project_id": "-Users-me-project",
      "project_path": "/Users/me/project",
      "todo_data": {...},
      "created_at": 1710000000,
      "first_message": "User's first message",
      "message_timestamp": "2024-03-09T12:00:00.000Z",
      "message_count": 42,
      "status": "completed",
      "total_duration": 1800.5
    },
    {...}
  ]
}
```

**Response Fields** (per session):
- `id` (string) - Session ID
- `project_id` (string) - Project ID this session belongs to
- `project_path` (string) - Real project path
- `todo_data` (object|null) - Todo data from `~/.claude/todos/{id}.json` if exists
- `created_at` (number) - Session creation time (Unix seconds)
- `first_message` (string|null) - First user message (filtered)
- `message_timestamp` (string|null) - First message timestamp
- `message_count` (number) - Total number of messages in the session
- `status` (string) - Session status: `'completed'`, `'ongoing'`, or `'pending'`
- `total_duration` (number|null) - Total session duration in seconds (from first to last message)

**Examples**:

```bash
# Get all sessions
curl "http://localhost:8521/claude/sessions"

# Get first 20 sessions
curl "http://localhost:8521/claude/sessions?limit=20"

# Get next 20 sessions (pagination)
curl "http://localhost:8521/claude/sessions?limit=20&offset=20"

# Filter sessions by project path
curl "http://localhost:8521/claude/sessions?projectPath=/Users/me/project"

# Combined: filter and paginate
curl "http://localhost:8521/claude/sessions?projectPath=/Users/me/project&limit=10&offset=0"
```

### Get session by ID

**GET** `/claude/sessions/{session_id}`

Retrieve session history by session ID only, automatically searching all projects.

**Path Parameters**:
- `session_id` (string, required) - Session ID (with or without `.jsonl` extension)

**Returns**:
```json
{
  "type": "session_history",
  "session_id": "026f8ccd-168a-412f-a206-b1c898ada18b",
  "messages": [
    {...},
    {...}
  ]
}
```

**Example**:

```bash
curl "http://localhost:8521/claude/sessions/026f8ccd-168a-412f-a206-b1c898ada18b"
```