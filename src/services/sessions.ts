import { ApiSession, ApiSessionsResponse, SessionData, ApiSessionHistoryResponse } from "@/types/session";
import mockSessionData from "@/data/mock/b7721e43-5a5f-4d89-bd0d-285b3f84cacf.json";

export interface FetchSessionsOptions {
  limit?: number;
  offset?: number;
  projectPath?: string;
}

/**
 * Fetch sessions from the API with pagination support
 * Falls back to mock data if the API is unavailable
 *
 * @param options - Pagination options (limit, offset)
 * @returns Array of ApiSession objects
 */
export const fetchSessions = async (
  options: FetchSessionsOptions = {}
): Promise<ApiSession[]> => {
  const { limit = 20, offset = 0, projectPath } = options;

  try {
    const url = new URL("http://localhost:8521/claude/sessions");
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("offset", String(offset));
    if (projectPath) {
      url.searchParams.set("projectPath", projectPath);
    }

    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: ApiSessionsResponse = await response.json();
    return data.sessions;
  } catch (error) {
    console.error("Failed to fetch sessions:", error);
    console.warn("Using mock data as fallback for debugging");

    // Use mock data as fallback when API is unavailable
    const mockTasks = (await import("@/data/mock/tasks")).mockTasks;

    return mockTasks
      .slice(offset, offset + limit)
      .map((task) => {
        const nowSeconds = Math.floor(Date.now() / 1000);
        return {
          id: task.id,
          project_id: task.repository.replace("/", "-"),
          project_path: `/${task.repository}`,
          todo_data: null,
          created_at: nowSeconds,
          first_message: task.title,
          message_timestamp: new Date().toISOString(),
          message_count: 0,
          status: task.status === "merged" ? "completed" : task.status === "warning" ? "pending" : "ongoing",
          total_duration: null,
        } satisfies ApiSession;
      });
  }
};

/**
 * Fetch session detail data by session ID
 * Falls back to mock data if the API is unavailable
 */
export const fetchSessionData = async (sessionId: string): Promise<SessionData> => {
  try {
    const response = await fetch(`http://localhost:8521/claude/sessions/${sessionId}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: ApiSessionHistoryResponse = await response.json();

    if (data.type === "session_history" && data.messages) {
      return { messages: data.messages };
    } else {
      throw new Error("Invalid response format");
    }
  } catch (error) {
    console.error("Failed to fetch session data, falling back to mock data:", error);
    // Fallback to mock data when API fails
    return mockSessionData as SessionData;
  }
};

/**
 * Delete a session by ID
 * @param sessionId - The session ID to delete
 * @returns Promise that resolves when deletion is successful
 */
export const deleteSession = async (sessionId: string): Promise<void> => {
  const response = await fetch(`http://localhost:8521/claude/sessions/${sessionId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(`Failed to delete session: ${response.status}`);
  }
};
