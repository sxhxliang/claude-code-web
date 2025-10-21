/**
 * Execution streaming strategy - creates new session
 */

import { StreamingCallbacks, ExecutionStreamingConfig } from "../types";
import { SSEStreamingStrategy } from "./SSEStreamingStrategy";

export class ExecutionStreamingStrategy extends SSEStreamingStrategy {
  constructor(
    private config: ExecutionStreamingConfig,
    callbacks: StreamingCallbacks
  ) {
    super(callbacks);
  }

  protected getStreamUrl(): string {
    return "http://localhost:8521/sessions";
  }

  protected getFetchOptions(): RequestInit {
    return {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(this.config.request),
    };
  }
}
