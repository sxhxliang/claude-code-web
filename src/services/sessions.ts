import { ApiSession, ApiSessionsResponse, SessionData, ApiSessionHistoryResponse } from "@/types/session";
import { Task, mockTasks } from "@/data/mock/tasks";
import mockSessionData from "@/data/mock/b7721e43-5a5f-4d89-bd0d-285b3f84cacf.json";
import { formatRelativeTime } from "@/utils/date";

// Transform API session data to Task format
const transformSessionToTask = (session: ApiSession): Task => {
  // Extract repository name from project_path (e.g., "/Users/me/project" -> "project")
  const repository = session.project_path.split('/').filter(Boolean).pop() || session.project_id;

  // Format date using relative time
  const date = formatRelativeTime(session.created_at);

  // Determine status based on session status
  let status: Task["status"];
  if (session.status === "ongoing") {
    status = "open";
  } else if (session.status === "completed") {
    status = "merged";
  } else {
    status = "warning";
  }

  // Use first_message as title, fallback to session ID
  const title = session.first_message || `Session ${session.id.slice(0, 8)}`;

  return {
    id: session.id,
    title: title,
    date: date,
    repository: repository,
    branch: "", // API doesn't provide branch info
    status: status,
  };
};

export interface FetchSessionsOptions {
  limit?: number;
  offset?: number;
}

export interface FetchSessionsResult {
  tasks: Task[];
  hasMore: boolean;
}

/**
 * Fetch sessions from the API with pagination support
 * Falls back to mock data if the API is unavailable
 *
 * @param options - Pagination options (limit, offset)
 * @returns Object containing tasks array and hasMore flag
 */
export const fetchSessions = async (
  options: FetchSessionsOptions = {}
): Promise<FetchSessionsResult> => {
  const { limit = 20, offset = 0 } = options;

  try {
    const url = new URL("http://localhost:8521/claude/sessions");
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("offset", String(offset));

    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: ApiSessionsResponse = await response.json();
    const transformedTasks = data.sessions.map(transformSessionToTask);

    // If we got fewer items than requested, there's no more data
    const hasMore = transformedTasks.length === limit;

    return {
      tasks: transformedTasks,
      hasMore,
    };
  } catch (error) {
    console.error("Failed to fetch sessions:", error);
    console.warn("Using mock data as fallback for debugging");

    // Use mock data as fallback when API is unavailable
    // Simulate pagination with mock data
    const start = offset;
    const end = offset + limit;
    const paginatedMockTasks = mockTasks.slice(start, end);

    return {
      tasks: paginatedMockTasks,
      hasMore: end < mockTasks.length,
    };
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
