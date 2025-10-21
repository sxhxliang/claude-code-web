/**
 * Mock streaming strategy for development
 */

import { Message } from "@/types/session";
import mockSessionData from "@/data/mock/session.json";
import {
  StreamingStrategy,
  StreamingCallbacks,
  MockStreamingConfig,
} from "../types";

export class MockStreamingStrategy implements StreamingStrategy {
  private isStreaming = false;
  private currentIndex = 0;
  private intervalId: number | null = null;
  private messages: Message[] = [];

  constructor(
    private config: MockStreamingConfig,
    private callbacks: StreamingCallbacks
  ) {
    if (mockSessionData && "messages" in mockSessionData) {
      this.messages = (mockSessionData as { messages: Message[] }).messages;
    }
  }

  async start(): Promise<void> {
    if (this.isStreaming) {
      console.warn("Mock streaming already in progress");
      return;
    }

    this.isStreaming = true;
    this.currentIndex = 0;

    this.intervalId = window.setInterval(() => {
      try {
        if (this.currentIndex >= this.messages.length) {
          this.stop();
          this.callbacks.onComplete?.();
          return;
        }

        const message = this.messages[this.currentIndex];
        this.callbacks.onMessage?.(message);
        this.currentIndex++;
      } catch (error) {
        this.stop();
        this.callbacks.onError?.(
          error instanceof Error ? error : new Error(String(error))
        );
      }
    }, this.config.interval ?? 1000);
  }

  stop(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isStreaming = false;
  }

  isActive(): boolean {
    return this.isStreaming;
  }

  reset(): void {
    this.stop();
    this.currentIndex = 0;
  }
}
