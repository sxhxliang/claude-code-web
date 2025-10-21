/**
 * Real-time SSE streaming service for execution sessions
 * Connects to GET /sessions/{session_id} to receive live output
 */

import { Message } from "@/types/session";

export type StreamingCallback = (message: Message) => void;
export type StreamingCompleteCallback = () => void;
export type StreamingErrorCallback = (error: Error) => void;

interface SSESessionInfoEvent {
  type: "session_info";
  session_id: string;
  from_line: number;
}

interface SSEOutputEvent {
  type: "output";
  line: number;
  content: string;
  content_json?: any;
}

interface SSECompletionEvent {
  type: "completion";
  success: boolean;
  exit_code?: number;
  error?: string;
  total_lines: number;
}

type SSEEvent = SSESessionInfoEvent | SSEOutputEvent | SSECompletionEvent;

/**
 * Real-time SSE streaming service for task execution
 * Connects to the backend session endpoint and streams messages
 */
export class RealTimeStreamingService {
  private isStreaming: boolean = false;
  private abortController: AbortController | null = null;
  private sessionId: string | null = null;

  /**
   * Start streaming from a session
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
      const url = new URL(`http://localhost:8521/claude/execution-sessions/${sessionId}`);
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
  private convertOutputToMessage(event: SSEOutputEvent): Message {
    // Try to parse content as JSON
    let parsedContent: any = null;
    try {
      parsedContent = JSON.parse(event.content);
    } catch {
      // Content is not JSON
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
