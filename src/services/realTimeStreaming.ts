/**
 * Real-time SSE streaming service for execution sessions
 * Supports both:
 * - POST /sessions - Create new execution session and stream output
 * - GET /sessions/{session_id} - Connect to existing session and stream output
 */

import { Message } from "@/types/session";

export type StreamingCallback = (message: Message) => void;
export type StreamingCompleteCallback = () => void;
export type StreamingErrorCallback = (error: Error) => void;

// Request types for creating sessions
export interface CreateSessionRequest {
  prompt: string;
  project_path: string;
  executor: string;
  model?: number;
}

// SSE Event types
export interface SessionInfoEvent {
  type: "session_info";
  session_id: string;
  from_line: number;
}

export interface OutputEvent {
  type: "output";
  line: number;
  content: string;
  content_json?: {
    type?: string;
    subtype?: string;
    uuid?: string;
    session_id?: string;
    [key: string]: any;
  };
}

export interface CompletionEvent {
  type: "completion";
  success: boolean;
  exit_code?: number;
  error?: string;
  total_lines: number;
}

export type SSEEvent = SessionInfoEvent | OutputEvent | CompletionEvent;

/**
 * Real-time SSE streaming service for task execution
 * Connects to the backend session endpoint and streams messages
 */
export class RealTimeStreamingService {
  private isStreaming: boolean = false;
  private abortController: AbortController | null = null;
  private sessionId: string | null = null;

  /**
   * Create a new execution session and stream output (POST /sessions)
   * @param request - Session creation parameters
   * @param onMessage - Callback for each message
   * @param onComplete - Callback when streaming completes
   * @param onError - Callback for errors
   */
  async createAndStream(
    request: CreateSessionRequest,
    onMessage: StreamingCallback,
    onComplete: StreamingCompleteCallback,
    onError: StreamingErrorCallback
  ): Promise<void> {
    if (this.isStreaming) {
      console.warn("Streaming is already in progress");
      return;
    }

    this.isStreaming = true;
    this.abortController = new AbortController();

    console.log("Creating execution session...");
    console.log("Request:", request);

    try {
      const response = await fetch("http://localhost:8521/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
        signal: this.abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (this.isStreaming) {
        const { done, value } = await reader.read();

        if (done) {
          this.stop();
          onComplete();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");

        // Keep the last incomplete line in buffer
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = line.slice(6); // Remove "data: " prefix
              const event = JSON.parse(data) as SSEEvent;

              // For output events, try to parse content as JSON for content_json
              if (event.type === "output") {
                try {
                  const contentJson = JSON.parse(event.content);
                  (event as OutputEvent).content_json = contentJson;
                } catch {
                  // Content is not JSON, keep as is
                }

                // Convert output event to Message format
                const message: Message = this.convertOutputToMessage(event as OutputEvent);
                onMessage(message);
              } else if (event.type === "completion") {
                console.log("Stream completed:", event);
              } else if (event.type === "session_info") {
                console.log("Session info:", event);
                // Store session ID for reference
                this.sessionId = (event as SessionInfoEvent).session_id;
              }
            } catch (e) {
              console.error("Failed to parse SSE event:", e);
            }
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        console.log("Streaming was aborted");
      } else {
        this.stop();
        onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  }

  /**
   * Start streaming from an existing session (GET /sessions/{session_id})
   * @param sessionId - Backend session ID to connect to
   * @param onMessage - Callback for each message
   * @param onComplete - Callback when streaming completes
   * @param onError - Callback for errors
   * @param fromLine - Start from specific line (default: 0)
   */
  async start(
    sessionId: string,
    onMessage: StreamingCallback,
    onComplete: StreamingCompleteCallback,
    onError: StreamingErrorCallback,
    fromLine: number = 0
  ): Promise<void> {
    if (this.isStreaming) {
      console.warn("Streaming is already in progress");
      return;
    }

    this.isStreaming = true;
    this.sessionId = sessionId;
    this.abortController = new AbortController();

    try {
      const url = new URL(`http://localhost:8521/sessions/${sessionId}`);
      if (fromLine > 0) {
        url.searchParams.set("from_line", String(fromLine));
      }

      const response = await fetch(url.toString(), {
        signal: this.abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (this.isStreaming) {
        const { done, value } = await reader.read();

        if (done) {
          this.stop();
          onComplete();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");

        // Keep the last incomplete line in buffer
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = line.slice(6); // Remove "data: " prefix
              const event = JSON.parse(data) as SSEEvent;

              // Convert SSE events to Message format
              if (event.type === "output") {
                const message: Message = this.convertOutputToMessage(event);
                onMessage(message);
              } else if (event.type === "completion") {
                console.log("Stream completed:", event);
              } else if (event.type === "session_info") {
                console.log("Session info:", event);
              }
            } catch (e) {
              console.error("Failed to parse SSE event:", e);
            }
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        console.log("Streaming was aborted");
      } else {
        this.stop();
        onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  }

  /**
   * Convert SSE output event to Message format
   */
  private convertOutputToMessage(event: OutputEvent): Message {
    // Try to parse content as JSON if not already parsed
    let parsedContent: any = event.content_json || null;

    if (!parsedContent) {
      try {
        parsedContent = JSON.parse(event.content);
      } catch {
        // Content is not JSON
      }
    }

    // If content is parsed JSON, use it as the message
    if (parsedContent && typeof parsedContent === "object") {
      return parsedContent as Message;
    }

    // Otherwise, create a simple text message
    return {
      type: "text",
      role: "assistant",
      content: [
        {
          type: "text",
          text: event.content,
        },
      ],
    } as Message;
  }

  /**
   * Stop streaming
   */
  stop(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.isStreaming = false;
  }

  /**
   * Check if streaming is active
   */
  getIsStreaming(): boolean {
    return this.isStreaming;
  }

  /**
   * Reset streaming state
   */
  reset(): void {
    this.stop();
    this.sessionId = null;
  }

  /**
   * Get current session ID
   */
  getSessionId(): string | null {
    return this.sessionId;
  }
}

/**
 * Get executor name from model name
 */
export const getExecutorFromModel = (modelName: string): string => {
  const normalized = modelName.toLowerCase().trim();

  if (normalized.includes("claude")) return "claude";
  if (normalized.includes("codex")) return "Codex";
  if (normalized.includes("gemini")) return "Gemini";
  if (normalized.includes("qwen")) return "Qwen";

  // Default to Claude Code
  return "Claude Code";
};

/**
 * Extract Claude Code UUID from output event
 * Returns the UUID if found in content_json, otherwise null
 */
export const extractClaudeUUID = (event: OutputEvent): string | null => {
  if (!event.content_json) return null;

  const { type, subtype, uuid } = event.content_json;

  // Check if this is a system init event with UUID
  if (type === "system" && subtype === "init" && uuid) {
    return uuid;
  }

  return null;
};
