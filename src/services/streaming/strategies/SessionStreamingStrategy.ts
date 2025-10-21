/**
 * Session streaming strategy - connects to existing session
 */

import { StreamingCallbacks, SessionStreamingConfig } from "../types";
import { SSEStreamingStrategy } from "./SSEStreamingStrategy";

export class SessionStreamingStrategy extends SSEStreamingStrategy {
  constructor(
    private config: SessionStreamingConfig,
    callbacks: StreamingCallbacks
  ) {
    super(callbacks);
  }

  protected getStreamUrl(): string {
    const url = new URL(
      `http://localhost:8521/claude/execution-sessions/${this.config.sessionId}`
    );
    if (this.config.fromLine && this.config.fromLine > 0) {
      url.searchParams.set("from_line", String(this.config.fromLine));
    }
    return url.toString();
  }

  protected getFetchOptions(): RequestInit {
    return {
      method: "GET",
    };
  }
}
