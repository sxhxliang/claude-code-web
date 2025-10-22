/**
 * Unified streaming service types and interfaces
 */

import { Message } from "@/types/session";

// ============================================================================
// SSE Event Types
// ============================================================================

export interface SSESessionInfoEvent {
  type: "session_info";
  session_id: string;
  from_line: number;
}

export interface SSEOutputEvent {
  type: "output";
  line: number;
  content: string;
  content_json?: {
    type?: string;
    subtype?: string;
    uuid?: string;
    session_id?: string;
    cwd?: string;
    tools?: string[];
    [key: string]: any;
  };
}

export interface SSECompletionEvent {
  type: "completion";
  success: boolean;
  exit_code?: number;
  error?: string;
  total_lines: number;
}

export type SSEEvent = SSESessionInfoEvent | SSEOutputEvent | SSECompletionEvent;

// ============================================================================
// Streaming Callbacks
// ============================================================================

export type StreamingMessageCallback = (message: Message) => void;
export type StreamingEventCallback = (event: SSEEvent) => void;
export type StreamingCompleteCallback = () => void;
export type StreamingErrorCallback = (error: Error) => void;

// ============================================================================
// Session Creation Request
// ============================================================================

export interface CreateSessionRequest {
  prompt: string;
  project_path: string;
  executor: string;
  model?: number;
}

// ============================================================================
// Streaming Strategy Interface
// ============================================================================

export interface StreamingStrategy {
  /**
   * Start streaming
   */
  start(): Promise<void>;

  /**
   * Stop streaming
   */
  stop(): void;

  /**
   * Check if streaming is active
   */
  isActive(): boolean;

  /**
   * Reset streaming state
   */
  reset(): void;
}

// ============================================================================
// Streaming Configuration
// ============================================================================

export interface MockStreamingConfig {
  mode: "mock";
  interval?: number; // Delay between messages in milliseconds
}

export interface SessionStreamingConfig {
  mode: "session";
  sessionId: string;
  fromLine?: number;
}

export interface ExecutionStreamingConfig {
  mode: "execution";
  request: CreateSessionRequest;
}

export interface ContinuationStreamingConfig {
  mode: "continuation";
  sessionId: string;
  prompt: string;
}

export type StreamingConfig =
  | MockStreamingConfig
  | SessionStreamingConfig
  | ExecutionStreamingConfig
  | ContinuationStreamingConfig;

// ============================================================================
// Streaming Callbacks Configuration
// ============================================================================

export interface StreamingCallbacks {
  onMessage?: StreamingMessageCallback;
  onEvent?: StreamingEventCallback;
  onComplete?: StreamingCompleteCallback;
  onError?: StreamingErrorCallback;
}
