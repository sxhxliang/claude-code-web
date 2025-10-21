/**
 * API service for creating and managing command execution sessions
 */

export interface CreateSessionRequest {
  prompt: string;
  project_path: string;
  executor: string;
  model?: number;
}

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
    cwd?: string;
    tools?: string[];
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
 * Create a new execution session and stream output
 *
 * @param request - Session creation parameters
 * @param onEvent - Callback for each SSE event
 * @param onError - Callback for errors
 * @returns Promise that resolves when stream completes
 */
export const createExecutionSession = async (
  request: CreateSessionRequest,
  onEvent: (event: SSEEvent) => void,
  onError?: (error: Error) => void
): Promise<void> => {

  console.log("Creating execution session...");
  console.log("Request:", request);
  try {
    const response = await fetch("http://localhost:8521/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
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

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");

      // Keep the last incomplete line in buffer
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const data = line.slice(6); // Remove "data: " prefix
            const event = JSON.parse(data) as SSEEvent;
            console.log("Parsed SSE event:", event);
            // For output events, try to parse content as JSON for content_json
            if (event.type === "output") {
              try {
                const contentJson = JSON.parse(event.content);
                (event as OutputEvent).content_json = contentJson;
              } catch {
                // Content is not JSON, keep as is
              }
            }

            onEvent(event);
          } catch (e) {
            console.error("Failed to parse SSE event:", e);
          }
        }
      }
    }
  } catch (error) {
    console.error("Failed to create execution session:", error);
    if (onError) {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
    throw error;
  }
};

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
