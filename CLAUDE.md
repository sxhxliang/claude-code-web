# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a React + TypeScript web application that provides a UI for Claude Code sessions. It displays coding sessions, allows interaction with the Claude Code backend API, and streams execution results in real-time.

## Commands

### Development
```bash
npm run dev        # Start development server on port 8080
npm run build      # Production build
npm run build:dev  # Development build (includes component tagging)
npm run preview    # Preview production build
npm run lint       # Run ESLint
```

### Backend API
The application expects a Claude Code backend API server running on `http://localhost:8521` with the following endpoints:
- `GET /claude/sessions` - Fetch sessions list (supports limit, offset, projectPath params)
- `GET /claude/sessions/{id}` - Fetch session details
- `DELETE /claude/sessions/{id}` - Delete a session
- `POST /sessions` - Create execution session (SSE stream)
- `GET /sessions/{id}` - Connect to existing session (SSE stream, supports from_line param)

## Architecture

### Core Data Flow
1. **Sessions Service** (`src/services/sessions.ts`): Manages session CRUD operations, includes fallback to mock data in `src/data/mock/`
2. **Streaming Services**:
   - `src/services/streamingSession.ts` - Mock streaming for development
   - `src/services/realTimeStreaming.ts` - Real-time SSE streaming for both POST /sessions (create) and GET /sessions/{id} (connect)
3. **Type Definitions** (`src/types/session.ts`): Core types for messages, sessions, tool calls, and API responses

### Component Structure
- **Main Layout** (`src/pages/Index.tsx`): Two-panel layout with Sidebar and ChatPanel, manages session state and streaming
- **Sidebar** (`src/components/Sidebar.tsx`): Session list and navigation, project selection
- **ChatPanel** (`src/components/ChatPanel.tsx`): Message display with tool call visualization using collapsible sections
- **UI Components** (`src/components/ui/`): shadcn/ui components (accordion, button, card, etc.)

### Key Patterns

**Message Content Types**: Messages can have content as either a string or an array containing TextContent, ToolUseContent, ToolResultContent, or ThinkingContent. Handle both formats when processing messages.

**Tool Call Visualization**: Tool calls are rendered with collapsible sections showing arguments and results. Tool responses are linked to their calls via `tool_use_id`/`tool_call_id`.

**API Status Mapping**:
- API status "ongoing" → Sidebar status "open"
- API status "completed" → Sidebar status "answered"
- API status "pending" → Sidebar status "open"
- Active selected session → Sidebar status "active"

**Mock Data Fallback**: All API services include fallback to mock data in `src/data/mock/` for offline development. Services log warnings when using fallback data.

**Todo Status Display**: Todo items from TodoWrite tool calls display status icons:
- `completed` → Green CheckCircle
- `in_progress` → Blue Clock
- `pending` → Gray Circle

### Custom Hooks
Located in `src/hooks/taskDetail/`:
- `useSessionData` - Session data fetching with React Query
- `useStreamingControls` - Streaming state management, handles both creation and connection
- `useMessageFilter` - Message filtering logic
- `useMessageNavigation` - Message navigation

### Styling
- **Tailwind CSS** with custom theme in `tailwind.config.ts`
- **Color System**: Uses CSS variables (HSL format) for theming with semantic color names (primary, secondary, destructive, success, info, sidebar)
- **Dark Mode**: Supported via class-based dark mode
- **Component Library**: shadcn/ui with custom extensions in `@/components/ui`
- **Typography Plugin**: @tailwindcss/typography for markdown rendering

### Path Aliases
`@/` maps to `./src/` (configured in vite.config.ts and tsconfig.json)

## TypeScript Configuration
- `noImplicitAny: false` - Allows implicit any types
- `strictNullChecks: false` - Nullable types not strictly checked
- `noUnusedLocals: false` - Unused variables allowed
- `noUnusedParameters: false` - Unused parameters allowed

When adding new features, follow existing patterns for type safety while being aware of relaxed strictness settings.

## Development Notes

### Adding New UI Components
1. Use shadcn/ui CLI to add components: `npx shadcn@latest add [component-name]`
2. Components are installed to `src/components/ui/`
3. Import using path alias: `import { Button } from "@/components/ui/button"`

### Working with Sessions
- Session data comes from backend API with fallback to mock data
- Session IDs are UUIDs
- Use `formatRelativeTime` from `src/utils/date.ts` for date formatting
- API returns ApiSession format, which includes: id, project_id, project_path, todo_data, created_at, first_message, message_timestamp, message_count, status, total_duration
- Session history endpoint returns ApiSessionHistoryResponse with messages array

### Streaming Implementation
For real-time streaming, use `RealTimeStreamingService` from `src/services/realTimeStreaming.ts`:

**Create new session (POST /sessions):**
```typescript
const service = new RealTimeStreamingService();
await service.createAndStream(
  { prompt, project_path, executor, model },
  onMessage,
  onComplete,
  onError
);
```

**Connect to existing session (GET /sessions/{id}):**
```typescript
const service = new RealTimeStreamingService();
await service.start(sessionId, onMessage, onComplete, onError, fromLine);
```

**SSE Event Handling:**
- `SessionInfoEvent` - Contains session_id and from_line
- `OutputEvent` - Contains line number, content string, and optional content_json
- `CompletionEvent` - Contains success flag, exit_code, error, and total_lines

**Key Implementation Details:**
- SSE events arrive with `data: ` prefix
- OutputEvent content is parsed as JSON to populate content_json field
- `convertOutputToMessage` transforms OutputEvent to Message format
- If content_json exists and is an object, it's used directly as the Message
- Otherwise, a text Message is created from the content string
- Use `extractClaudeUUID` helper to extract Claude Code UUID from system init events

### Message Processing
Tool calls and responses are linked via `tool_use_id`. When rendering messages:
- Build a map of tool_use_id → tool response
- Render assistant messages with tool_calls alongside their corresponding tool results
- Support both string and structured array content formats
- Message types include: "user", "assistant", "error", "system", "file-history-snapshot", "summary"

### State Management
- React Query for server state (sessions, session data, working directories)
- Query keys: `["sessions", projectPath]`, `["session-detail", sessionId]`, `["working-directories"]`
- Local state in Index.tsx for selected project, selected session, and creation state
- Streaming state managed by useStreamingControls hook
