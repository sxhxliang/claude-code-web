# Claude Code Web UI - QWEN Context

## Project Overview

This is a React + TypeScript web application that provides a visual interface for Claude Code sessions, enabling real-time interaction with AI coding assistants. The application displays coding sessions, allows interaction with the Claude Code backend API, and streams execution results in real-time.

## Architecture & Core Components

### Project Structure
```
src/
├── components/        # React components
│   ├── ui/           # shadcn/ui components library
│   ├── Sidebar.tsx   # Session list sidebar navigation
│   └── ChatPanel.tsx # Main message display panel
├── services/         # API and streaming services
├── hooks/            # Custom React Hooks
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
└── pages/            # Page components (e.g., Index.tsx main page)
```

### Key Data Flow
1. **Sessions Service** (`src/services/sessions.ts`): Manages session CRUD operations, transforms API responses to internal Task format, includes fallback to mock data
2. **Streaming Services**:
   - `src/services/streamingSession.ts` - Mock streaming for development
   - `src/services/sessionExecution.ts` - Real-time SSE execution streaming from backend
   - `src/services/realTimeStreaming.ts` - Additional streaming utilities
3. **Type Definitions** (`src/types/session.ts`): Core types for messages, sessions, tool calls, and API responses

### Main Components
- **Main Layout** (`src/pages/Index.tsx`): Two-panel layout with Sidebar and ChatPanel
- **Sidebar** (`src/components/Sidebar.tsx`): Session list and navigation
- **ChatPanel** (`src/components/ChatPanel.tsx`): Message display with tool call visualization
- **UI Components** (`src/components/ui/`): shadcn/ui components (accordion, button, card, etc.)

## Technology Stack

- **Frontend Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **UI Components**: shadcn/ui + Radix UI
- **Styling**: Tailwind CSS
- **State Management**: TanStack Query
- **Routing**: React Router
- **Theme**: Supports dark mode

## Development & Building Commands

### Development
```bash
npm run dev        # Start development server on port 8080
npm run build      # Production build
npm run build:dev  # Development build (includes component tagging)
npm run preview    # Preview production build
npm run lint       # Run ESLint
```

### Backend API Dependencies
The application expects a Claude Code backend API server running on `http://localhost:8521` with the following endpoints:

- `GET /claude/projects/working-directories` - Fetch working directories list
- `GET /claude/sessions` - Fetch sessions list
- `GET /claude/sessions/{id}` - Fetch session details
- `DELETE /claude/sessions/{id}` - Delete a session
- `POST /sessions` - Create execution session (SSE stream)

## Key Development Patterns

### Message Content Types
Messages can have content as either a string or an array containing TextContent, ToolUseContent, or ToolResultContent. Handle both formats when processing messages.

### Tool Call Visualization
Tool calls are rendered with collapsible sections showing arguments and results. The ToolCallDisplay component maps tool responses to their calls via tool_call_id.

### Session Status Mapping
- API status "ongoing" → UI status "open"
- API status "completed" → UI status "answered"
- API status "pending" → UI status "warning"

### Mock Data Fallback
All API services include fallback to mock data in `src/data/mock/` for offline development.

## Custom Hooks
Located in `src/hooks/`:
- `useSessionData` - Session data fetching
- `useStreamingControls` - Streaming state management
- `useMessageFilter` - Message filtering logic
- `useMessageNavigation` - Message navigation

## Styling & Theming
- **Tailwind CSS** with custom configuration in `tailwind.config.ts`
- **Color System**: Uses CSS variables (HSL format) for theming with semantic color names (primary, secondary, destructive, etc.)
- **Dark Mode**: Supported via class-based dark mode
- **Component Library**: shadcn/ui with custom extensions in `@/components/ui`

## TypeScript Configuration
- `noImplicitAny: false` - Allows implicit any types
- `strictNullChecks: false` - Nullable types not strictly checked
- `noUnusedLocals: false` - Unused variables allowed
- Path aliases: `@/` maps to `./src/`

## Component Development Notes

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
For real-time streaming:
1. Use `createExecutionSession` from `src/services/sessionExecution.ts`
2. Handle SSE events: SessionInfoEvent, OutputEvent, CompletionEvent
3. Parse `content_json` field in OutputEvent for structured data
4. Check for Claude UUID in system init events

### Message Processing
Tool calls and responses are linked via `tool_call_id`. When rendering messages:
- Build a map of tool_call_id → tool response
- Render assistant messages with tool_calls alongside their corresponding tool results
- Support both string and structured array content formats

## File Structure Conventions
- Use `@/` alias to reference `src/` directory (e.g., `@/components/ChatPanel`)
- TypeScript files use `.tsx` extension for components and `.ts` for services/utils
- Component files follow PascalCase naming convention
- Service files are in the `src/services/` directory
- Type definitions are centralized in the `src/types/` directory
- Utility functions are in the `src/utils/` directory

## Key UI Features
- Real-time streaming via Server-Sent Events (SSE)
- Collapsible tool call displays with syntax highlighting
- Support for various content types (text, tool use, tool results)
- Markdown rendering support
- Dark/light theme support
- Responsive design for different screen sizes
- Session management with status indicators