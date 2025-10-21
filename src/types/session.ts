// Session detail types for message content
export interface Todo {
  content: string;
  status: "completed" | "in_progress" | "pending";
  activeForm?: string;
}

// API types based on /claude/sessions endpoint
export interface ApiSession {
  id: string;
  project_id: string;
  project_path: string;
  todo_data: Todo[] | null;
  created_at: number;
  first_message: string | null;
  message_timestamp: string | null;
  message_count: number;
  status: "completed" | "ongoing" | "pending";
  total_duration: number | null;
}

export interface ApiSessionsResponse {
  type: "sessions";
  sessions: ApiSession[];
}

export interface ToolUseContent {
  id: string;
  name: string;
  input: Record<string, unknown>;
  type: "tool_use";
}

export interface ToolResultContent {
  content: string;
  tool_use_id: string;
  type: "tool_result";
}

export interface TextContent {
  text: string;
  type: "text";
}
export interface ThinkingContent {
  signature: string;
  thinking: string;
  type: "text";
}

export type MessageContent = string | Array<TextContent | ToolUseContent | ToolResultContent | ThinkingContent>;

export interface Message {
  type: "user" | "assistant" | "error" | "system" | "file-history-snapshot" | "summary";
  uuid: string;
  timestamp: string;
  isMeta?: boolean;
  summary?: string;
  message: {
    content: MessageContent;
    role?: string;
    id?: string;
    model?: string;
  };
  cwd?: string;
  gitBranch?: string;
  toolUseResult?: {
    durationMs: number;
    filenames?: string[];
    numFiles?: number;
    truncated?: boolean;
  };
}

export interface SessionData {
  messages: Message[];
}

export interface ApiSessionHistoryResponse {
  type: "session_history";
  session_id: string;
  messages: Message[];
}
