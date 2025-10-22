/**
 * Unified streaming service facade
 * Provides a single interface for all streaming operations
 */

import {
  StreamingConfig,
  StreamingCallbacks,
  StreamingStrategy,
} from "./types";
import { MockStreamingStrategy } from "./strategies/MockStreamingStrategy";
import { SessionStreamingStrategy } from "./strategies/SessionStreamingStrategy";
import { ExecutionStreamingStrategy } from "./strategies/ExecutionStreamingStrategy";
import { ContinuationStreamingStrategy } from "./strategies/ContinuationStreamingStrategy";

export class StreamingService {
  private strategy: StreamingStrategy | null = null;

  /**
   * Start streaming with the given configuration
   */
  async start(
    config: StreamingConfig,
    callbacks: StreamingCallbacks
  ): Promise<void> {
    if (this.strategy?.isActive()) {
      console.warn("Streaming already in progress");
      return;
    }

    this.strategy = this.createStrategy(config, callbacks);
    await this.strategy.start();
  }

  /**
   * Stop streaming
   */
  stop(): void {
    this.strategy?.stop();
  }

  /**
   * Check if streaming is active
   */
  isActive(): boolean {
    return this.strategy?.isActive() ?? false;
  }

  /**
   * Reset streaming state
   */
  reset(): void {
    this.strategy?.reset();
    this.strategy = null;
  }

  /**
   * Create appropriate strategy based on configuration
   */
  private createStrategy(
    config: StreamingConfig,
    callbacks: StreamingCallbacks
  ): StreamingStrategy {
    switch (config.mode) {
      case "mock":
        return new MockStreamingStrategy(config, callbacks);
      case "session":
        return new SessionStreamingStrategy(config, callbacks);
      case "execution":
        return new ExecutionStreamingStrategy(config, callbacks);
      case "continuation":
        return new ContinuationStreamingStrategy(
          {
            session_id: config.sessionId,
            prompt: config.prompt,
          },
          callbacks
        );
    }
  }
}
