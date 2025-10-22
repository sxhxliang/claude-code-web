/**
 * Continuation streaming strategy - continues existing session
 */

import { StreamingCallbacks } from "../types";
import { SSEStreamingStrategy } from "./SSEStreamingStrategy";

export interface ContinuationRequest {
  prompt: string;
  session_id: string;
}

export class ContinuationStreamingStrategy extends SSEStreamingStrategy {
  constructor(
    private request: ContinuationRequest,
    callbacks: StreamingCallbacks
  ) {
    super(callbacks);
  }

  protected getStreamUrl(): string {
    return `http://localhost:8521/claude/execution-sessions/${this.request.session_id}`;
  }

  protected getFetchOptions(): RequestInit {
    return {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: this.request.prompt,
      }),
    };
  }
}
