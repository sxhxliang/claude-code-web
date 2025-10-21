/**
 * Base SSE streaming strategy with shared SSE parsing logic
 */

import { Message } from "@/types/session";
import {
  StreamingStrategy,
  StreamingCallbacks,
  SSEEvent,
  SSEOutputEvent,
} from "../types";

export abstract class SSEStreamingStrategy implements StreamingStrategy {
  protected isStreaming = false;
  protected abortController: AbortController | null = null;

  constructor(protected callbacks: StreamingCallbacks) {}

  /**
   * Get the URL for SSE connection
   */
  protected abstract getStreamUrl(): string;

  /**
   * Get fetch options for the request
   */
  protected abstract getFetchOptions(): RequestInit;

  async start(): Promise<void> {
    if (this.isStreaming) {
      console.warn("SSE streaming already in progress");
      return;
    }

    this.isStreaming = true;
    this.abortController = new AbortController();

    try {
      const url = this.getStreamUrl();
      const options = this.getFetchOptions();

      const response = await fetch(url, {
        ...options,
        signal: this.abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      await this.processStream(reader);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        console.log("SSE streaming was aborted");
      } else {
        this.stop();
        this.callbacks.onError?.(
          error instanceof Error ? error : new Error(String(error))
        );
      }
    }
  }

  /**
   * Process the SSE stream
   */
  private async processStream(
    reader: ReadableStreamDefaultReader<Uint8Array>
  ): Promise<void> {
    const decoder = new TextDecoder();
    let buffer = "";

    while (this.isStreaming) {
      const { done, value } = await reader.read();

      if (done) {
        this.stop();
        this.callbacks.onComplete?.();
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");

      // Keep the last incomplete line in buffer
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          this.parseAndHandleEvent(line);
        }
      }
    }
  }

  /**
   * Parse and handle SSE event
   */
  private parseAndHandleEvent(line: string): void {
    try {
      const data = line.slice(6); // Remove "data: " prefix
      const event = JSON.parse(data) as SSEEvent;

      // Try to parse content as JSON for output events
      if (event.type === "output") {
        try {
          const contentJson = JSON.parse(event.content);
          (event as SSEOutputEvent).content_json = contentJson;
        } catch {
          // Content is not JSON, keep as is
        }
      }

      // Emit raw event
      this.callbacks.onEvent?.(event);

      // Convert to message if callback is provided
      if (this.callbacks.onMessage && event.type === "output") {
        const message = this.convertOutputToMessage(event as SSEOutputEvent);
        if (message) {
          this.callbacks.onMessage(message);
        }
      }
    } catch (e) {
      console.error("Failed to parse SSE event:", e);
    }
  }

  /**
   * Convert SSE output event to Message format
   */
  private convertOutputToMessage(event: SSEOutputEvent): Message | null {
    // If content_json exists and looks like a message, use it
    if (event.content_json && typeof event.content_json === "object") {
      // Check if it's already a message format
      if ("uuid" in event.content_json && "message" in event.content_json) {
        return event.content_json as Message;
      }
    }

    // Try to parse content as JSON message
    try {
      const parsed = JSON.parse(event.content);
      if (parsed && typeof parsed === "object" && "uuid" in parsed && "message" in parsed) {
        return parsed as Message;
      }
    } catch {
      // Not a JSON message
    }

    return null;
  }

  stop(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.isStreaming = false;
  }

  isActive(): boolean {
    return this.isStreaming;
  }

  reset(): void {
    this.stop();
  }
}
