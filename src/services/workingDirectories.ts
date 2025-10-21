/**
 * API service for fetching working directories
 */

export interface WorkingDirectory {
  path: string;
  shortname: string;
  lastDate: string;
  conversationCount: number;
}

export interface WorkingDirectoriesResponse {
  directories: WorkingDirectory[];
}

/**
 * Fetch working directories from the API
 * Returns all project working directories with metadata
 *
 * @returns Array of working directories
 */
export const fetchWorkingDirectories = async (): Promise<WorkingDirectory[]> => {
  try {
    const response = await fetch("http://localhost:8521/claude/projects/working-directories");

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: WorkingDirectoriesResponse = await response.json();
    return data.directories || [];
  } catch (error) {
    console.error("Failed to fetch working directories:", error);
    // Return empty array on error
    return [];
  }
};
