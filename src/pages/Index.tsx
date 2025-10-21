import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sidebar, type SidebarSession } from "@/components/Sidebar";
import { ChatPanel } from "@/components/ChatPanel";
import { fetchWorkingDirectories } from "@/services/workingDirectories";
import { fetchSessions, fetchSessionData, deleteSession } from "@/services/sessions";
import { StreamingService } from "@/services/streaming";
import type { ApiSession } from "@/types/session";
import { formatRelativeTime } from "@/utils/date";

const selectRepositoryName = (session: ApiSession): string => {
  const parts = session.project_path.split("/").filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
  }
  return parts.pop() ?? session.project_path ?? "未知项目";
};

const mapSessionToSidebarItem = (
  session: ApiSession,
  isActive: boolean
): SidebarSession => {
  let status: SidebarSession["status"] = "open";

  if (session.status === "completed") {
    status = "answered";
  } else if (session.status === "ongoing") {
    status = "open";
  } else {
    status = "open";
  }

  if (isActive) {
    status = "active";
  }

  const createdAtLabel =
    session.created_at != null ? formatRelativeTime(session.created_at) : undefined;

  return {
    id: session.id,
    title: session.first_message || `Session ${session.id.slice(0, 8)}`,
    repository: selectRepositoryName(session),
    status,
    createdAtLabel,
    messageCount: session.message_count,
  };
};

const Index = () => {
  const [selectedProjectPath, setSelectedProjectPath] = useState<string>();
  const [selectedSessionId, setSelectedSessionId] = useState<string>();
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const pendingSessionIdRef = useRef<string | null>(null);

  const {
    data: projects = [],
    isLoading: isProjectsLoading,
    error: projectsError,
    refetch: refetchProjects,
  } = useQuery({
    queryKey: ["working-directories"],
    queryFn: fetchWorkingDirectories,
  });

  useEffect(() => {
    if (projects.length > 0 && !selectedProjectPath) {
      setSelectedProjectPath(projects[0].path);
    }
  }, [projects, selectedProjectPath]);

  const {
    data: sessions = [],
    isLoading: isSessionsLoading,
    error: sessionsError,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ["sessions", selectedProjectPath],
    queryFn: () => fetchSessions({ projectPath: selectedProjectPath }),
    enabled: Boolean(selectedProjectPath),
  });

  useEffect(() => {
    if (!sessions || sessions.length === 0) {
      pendingSessionIdRef.current = null;
      setSelectedSessionId(undefined);
      return;
    }

    if (selectedSessionId && sessions.some((session) => session.id === selectedSessionId)) {
      if (pendingSessionIdRef.current === selectedSessionId) {
        pendingSessionIdRef.current = null;
      }
      return;
    }

    if (pendingSessionIdRef.current) {
      return;
    }

    setSelectedSessionId(sessions[0].id);
  }, [sessions, selectedSessionId]);

  const {
    data: sessionData,
    isLoading: isSessionDataLoading,
    error: sessionDataError,
    refetch: refetchSessionData,
  } = useQuery({
    queryKey: ["session-detail", selectedSessionId],
    queryFn: () => fetchSessionData(selectedSessionId!),
    enabled: Boolean(selectedSessionId),
  });

  const sidebarSessions: SidebarSession[] = useMemo(
    () =>
      sessions.map((session) =>
        mapSessionToSidebarItem(session, session.id === selectedSessionId)
      ),
    [sessions, selectedSessionId]
  );

  const selectedProject = useMemo(
    () => projects.find((project) => project.path === selectedProjectPath),
    [projects, selectedProjectPath]
  );

  const selectedSession = useMemo(
    () => sessions.find((session) => session.id === selectedSessionId),
    [sessions, selectedSessionId]
  );

  const handleProjectSelect = useCallback(
    (path: string) => {
      setSelectedProjectPath(path);
      setSelectedSessionId(undefined);
    },
    []
  );

  const handleSessionSelect = useCallback((sessionId: string) => {
    pendingSessionIdRef.current = null;
    setSelectedSessionId(sessionId);
  }, []);

  const handleSessionDelete = useCallback(
    async (sessionId: string) => {
      try {
        await deleteSession(sessionId);

        // If the deleted session was selected, clear selection
        if (selectedSessionId === sessionId) {
          setSelectedSessionId(undefined);
        }

        // Refetch sessions to update the list
        await refetchSessions();
      } catch (error) {
        console.error("Failed to delete session:", error);
        // You could add a toast notification here
      }
    },
    [selectedSessionId, refetchSessions]
  );

  const handlePromptSubmit = useCallback(
    (prompt: string, projectPath: string) => {
      setIsCreatingSession(true);

      const streamingService = new StreamingService();

      void streamingService
        .start(
          {
            mode: "execution",
            request: {
              prompt,
              project_path: projectPath,
              executor: "claude",
            },
          },
          {
            onEvent: (event) => {
              console.log("Received SSE event:", event);
              if (event.type === "output" && event.content_json?.type === "system" && event.content_json?.subtype === "init") {
                pendingSessionIdRef.current = event.content_json.session_id;
                setSelectedProjectPath(event.content_json.cwd);
                setSelectedSessionId(event.content_json.session_id);
                void refetchSessions();
              } else if (event.type === "completion") {
                void refetchSessions();
                void refetchSessionData();
              }
            },
            onError: (error) => {
              console.error("Execution session stream error:", error);
            },
            onComplete: () => {
              setIsCreatingSession(false);
            },
          }
        )
        .catch((error) => {
          console.error("Failed to create execution session:", error);
          setIsCreatingSession(false);
        });
    },
    [refetchSessions, refetchSessionData]
  );

  const sessionsLoadError =
    sessionsError instanceof Error ? sessionsError.message : sessionsError ? String(sessionsError) : null;

  const sessionDetailError =
    sessionDataError instanceof Error
      ? sessionDataError.message
      : sessionDataError
      ? String(sessionDataError)
      : null;

  // If loading sessions failed, expose message via sidebar empty state
  const sidebarSessionsWithError =
    sessionsLoadError && sessions.length === 0 ? [] : sidebarSessions;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <div className="w-[400px] flex-shrink-0">
        <Sidebar
          projects={projects}
          selectedProjectPath={selectedProjectPath}
          onProjectSelect={handleProjectSelect}
          sessions={sidebarSessionsWithError}
          selectedSessionId={selectedSessionId}
          onSessionSelect={handleSessionSelect}
          onSessionDelete={handleSessionDelete}
          isProjectLoading={isProjectsLoading}
          isSessionLoading={isSessionsLoading}
          isPromptSubmitting={isCreatingSession}
          onSubmitPrompt={handlePromptSubmit}
        />
        {projectsError && projects.length === 0 && (
          <div className="px-6 py-3 text-xs text-destructive">
            加载项目列表失败：{projectsError instanceof Error ? projectsError.message : String(projectsError)}
            <button
              className="ml-2 underline"
              onClick={() => {
                void refetchProjects();
              }}
            >
              重试
            </button>
          </div>
        )}
        {sessionsLoadError && (
          <div className="px-6 py-3 text-xs text-destructive">
            加载会话列表失败：{sessionsLoadError}
            <button
              className="ml-2 underline"
              onClick={() => {
                void refetchSessions();
              }}
            >
              重试
            </button>
          </div>
        )}
      </div>
      <ChatPanel
        sessionTitle={selectedSession?.first_message || undefined}
        projectName={selectedProject?.shortname}
        messages={sessionData?.messages}
        isLoading={isSessionDataLoading}
        error={sessionDetailError}
        onRetry={() => {
          void refetchSessionData();
        }}
        isSendDisabled={!selectedSessionId || isCreatingSession}
      />
    </div>
  );
};

export default Index;
