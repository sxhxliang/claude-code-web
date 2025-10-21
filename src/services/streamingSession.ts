import { Message } from "@/types/session";
import mockSessionData from "@/data/mock/session.json";

export type StreamingCallback = (message: Message) => void;
export type StreamingCompleteCallback = () => void;
export type StreamingErrorCallback = (error: Error) => void;

/**
 * Mock streaming API for session messages
 * Simulates streaming messages one by one from the mock session.json data
 */
export class StreamingSessionService {
  private isStreaming: boolean = false;
  private currentIndex: number = 0;
  private intervalId: number | null = null;
  private messages: Message[] = [];

  constructor() {
    // Load messages from mock session.json
    if (mockSessionData && 'messages' in mockSessionData) {
      this.messages = (mockSessionData as { messages: Message[] }).messages;
    }
  }

  /**
   * Start streaming messages
   * @param onMessage - Callback called for each message
   * @param onComplete - Callback called when streaming completes
   * @param onError - Callback called if an error occurs
   * @param interval - Delay between messages in milliseconds (default: 1000ms)
   */
  start(
    onMessage: StreamingCallback,
    onComplete: StreamingCompleteCallback,
    onError: StreamingErrorCallback,
    interval: number = 1000
  ): void {
    if (this.isStreaming) {
      console.warn("Streaming is already in progress");
      return;
    }

    this.isStreaming = true;
    this.currentIndex = 0;

    this.intervalId = window.setInterval(() => {
      try {
        if (this.currentIndex >= this.messages.length) {
          this.stop();
          onComplete();
          return;
        }

        const message = this.messages[this.currentIndex];
        onMessage(message);
        this.currentIndex++;
      } catch (error) {
        this.stop();
        onError(error instanceof Error ? error : new Error(String(error)));
      }
    }, interval);
  }

  /**
   * Stop streaming messages
   */
  stop(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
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
   * Reset streaming to start from beginning
   */
  reset(): void {
    this.stop();
    this.currentIndex = 0;
  }

  /**
   * Get total message count
   */
  getTotalMessages(): number {
    return this.messages.length;
  }

  /**
   * Get current streaming progress
   */
  getProgress(): { current: number; total: number } {
    return {
      current: this.currentIndex,
      total: this.messages.length,
    };
  }
}
