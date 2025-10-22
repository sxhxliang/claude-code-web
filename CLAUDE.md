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
- `GET /claude/sessions` - Fetch sessions list
- `GET /claude/sessions/{id}` - Fetch session details
- `DELETE /claude/sessions/{id}` - Delete a session
- `POST /sessions` - Create execution session (SSE stream)

## Architecture

### Core Data Flow
1. **Sessions Service** (`src/services/sessions.ts`): Manages session CRUD operations, transforms API responses to internal Task format, includes fallback to mock data
2. **Streaming Services**:
   - `src/services/streamingSession.ts` - Mock streaming for development
   - `src/services/realTimeStreaming.ts` - Real-time SSE streaming for both POST /sessions (create) and GET /sessions/{id} (connect)
3. **Type Definitions** (`src/types/session.ts`): Core types for messages, sessions, tool calls, and API responses

### Component Structure
- **Main Layout** (`src/pages/Index.tsx`): Two-panel layout with Sidebar and ChatPanel
- **Sidebar** (`src/components/Sidebar.tsx`): Session list and navigation
- **ChatPanel** (`src/components/ChatPanel.tsx`): Message display with tool call visualization
- **UI Components** (`src/components/ui/`): shadcn/ui components (accordion, button, card, etc.)

### Key Patterns

**Message Content Types**: Messages can have content as either a string or an array containing TextContent, ToolUseContent, or ToolResultContent. Handle both formats when processing messages.

**Tool Call Visualization**: Tool calls are rendered with collapsible sections showing arguments and results. The ToolCallDisplay component maps tool responses to their calls via tool_call_id.

**Session Status Mapping**:
- API status "ongoing" → UI status "open"
- API status "completed" → UI status "merged"
- API status "pending" → UI status "warning"

**Mock Data Fallback**: All API services include fallback to mock data in `src/data/mock/` for offline development.

### Custom Hooks
Located in `src/hooks/taskDetail/`:
- `useSessionData` - Session data fetching
- `useStreamingControls` - Streaming state management
- `useMessageFilter` - Message filtering logic
- `useMessageNavigation` - Message navigation

### Styling
- **Tailwind CSS** with custom theme in `tailwind.config.ts`
- **Color System**: Uses CSS variables (HSL format) for theming with semantic color names (primary, secondary, destructive, etc.)
- **Dark Mode**: Supported via class-based dark mode
- **Component Library**: shadcn/ui with custom extensions in `@/components/ui`

### Path Aliases
`@/` maps to `./src/` (configured in vite.config.ts and tsconfig.json)

## TypeScript Configuration
- `noImplicitAny: false` - Allows implicit any types
- `strictNullChecks: false` - Nullable types not strictly checked
- `noUnusedLocals: false` - Unused variables allowed
- `@typescript-eslint/no-unused-vars: "off"` - Unused vars not flagged

When adding new features, follow existing patterns for type safety while being aware of relaxed strictness settings.

## Development Notes

### Adding New UI Components
1. Use shadcn/ui CLI to add components: `npx shadcn@latest add [component-name]`
2. Components are installed to `src/components/ui/`
3. Import using path alias: `import { Button } from "@/components/ui/button"`

### Working with Sessions
- Session data comes from backend API with fallback to mock data
- Transform API responses using `transformSessionToTask` in sessions.ts
- Session IDs are UUIDs
- Use `formatRelativeTime` from `src/utils/date.ts` for date formatting

### Streaming Implementation
For real-time streaming, use `RealTimeStreamingService` from `src/services/realTimeStreaming.ts`:

**Create new session (POST):**
```typescript
const service = new RealTimeStreamingService();
await service.createAndStream(
  { prompt, project_path, executor, model },
  onMessage,
  onComplete,
  onError
);
```

**Connect to existing session (GET):**
```typescript
const service = new RealTimeStreamingService();
await service.start(sessionId, onMessage, onComplete, onError, fromLine);
```

**Key features:**
- Handle SSE events: SessionInfoEvent, OutputEvent, CompletionEvent
- Both POST and GET responses are automatically converted to Message format via `convertOutputToMessage`
- Parse `content_json` field in OutputEvent for structured data
- Check for Claude UUID using `extractClaudeUUID(event)` helper function

### Message Processing
Tool calls and responses are linked via `tool_call_id`. When rendering messages:
- Build a map of tool_call_id → tool response
- Render assistant messages with tool_calls alongside their corresponding tool results
- Support both string and structured array content formats
