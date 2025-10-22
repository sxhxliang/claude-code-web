import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sidebar, type SidebarSession } from "@/components/Sidebar";
import { ChatPanel } from "@/components/ChatPanel";
import { fetchWorkingDirectories } from "@/services/workingDirectories";
import { fetchSessions, fetchSessionData } from "@/services/sessions";
import { getExecutorFromModel } from "@/services/realTimeStreaming";
import { useStreamingControls } from "@/hooks/taskDetail/useStreamingControls";
import { useStreaming } from "@/contexts/StreamingContext";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import type { ApiSession, Message } from "@/types/session";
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
  isActive: boolean,
  isStreaming: boolean,
  streamingMessageCount: number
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
    isStreaming,
    streamingMessageCount,
  };
};

const Index = () => {
  const queryClient = useQueryClient();
  const streaming = useStreaming();
  const { toast } = useToast();
  const [selectedProjectPath, setSelectedProjectPath] = useState<string>();
  const [selectedSessionId, setSelectedSessionId] = useState<string>();
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [creatingSessionPrompt, setCreatingSessionPrompt] = useState<string>("");
  const [tempStreamingId, setTempStreamingId] = useState<string | null>(null);

  // Streaming controls for creating new sessions
  const {
    isStreaming,
    streamedMessages,
    createdSessionId,
    handleCreateAndStream,
  } = useStreamingControls();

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
      setSelectedSessionId(undefined);
      return;
    }

    if (selectedSessionId && sessions.some((session) => session.id === selectedSessionId)) {
      return;
    }

    setSelectedSessionId(sessions[0].id);
  }, [sessions, selectedSessionId]);

  // Handle session creation completion
  useEffect(() => {
    if (createdSessionId && !isStreaming && isCreatingSession) {
      console.log("Session creation completed, invalidating sessions cache...", createdSessionId);

      // Check if user is viewing another session
      const isViewingOtherSession = selectedSessionId && selectedSessionId !== createdSessionId;

      // Invalidate cache and refetch
      queryClient.invalidateQueries({ queryKey: ["sessions", selectedProjectPath] }).then(() => {
        console.log("Sessions cache invalidated");

        // If user is viewing another session, show toast notification
        if (isViewingOtherSession) {
          const sessionTitle = creatingSessionPrompt.length > 50
            ? creatingSessionPrompt.slice(0, 50) + "..."
            : creatingSessionPrompt;

          toast({
            title: "Session completed",
            description: `"${sessionTitle}" has finished streaming`,
            action: (
              <ToastAction
                altText="View session"
                onClick={() => setSelectedSessionId(createdSessionId)}
              >
                View
              </ToastAction>
            ),
          });
        } else {
          // Auto-select the new session
          setSelectedSessionId(createdSessionId);
        }

        // Clean up state
        setIsCreatingSession(false);
        setCreatingSessionPrompt("");
        setTempStreamingId(null);
      });
    }
  }, [createdSessionId, isStreaming, isCreatingSession, queryClient, selectedProjectPath, selectedSessionId, creatingSessionPrompt, toast]);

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
    () => {
      const mappedSessions = sessions.map((session) =>
        mapSessionToSidebarItem(
          session,
          session.id === selectedSessionId,
          streaming.isSessionStreaming(session.id),
          streaming.getStreamingMessageCount(session.id)
        )
      );

      // Add temporary session if creating
      if (isCreatingSession && tempStreamingId) {
        const tempSession: SidebarSession = {
          id: tempStreamingId,
          title: creatingSessionPrompt || "Creating new session...",
          repository: selectedProject?.shortname || "Unknown project",
          status: "active",
          messageCount: 0,
          isStreaming: true,
          streamingMessageCount: streaming.getStreamingMessageCount(tempStreamingId),
        };
        // Add temp session at the beginning
        return [tempSession, ...mappedSessions];
      }

      return mappedSessions;
    },
    [sessions, selectedSessionId, streaming, isCreatingSession, tempStreamingId, creatingSessionPrompt, selectedProject]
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
    setSelectedSessionId(sessionId);
  }, []);

  const handleSubmitPrompt = useCallback(
    (prompt: string, projectPath: string, sessionId?: string) => {
      if (!prompt.trim() || !projectPath) return;

      setIsCreatingSession(true);
      setCreatingSessionPrompt(prompt.trim());
      setSelectedSessionId(undefined); // Clear selection to show streaming panel

      // Get executor (default to "claude")
      const executor = getExecutorFromModel("claude");

      handleCreateAndStream(
        {
          prompt: prompt.trim(),
          project_path: projectPath,
          executor,
        },
        (tempId: string) => {
          // Save tempId immediately when it's created
          console.log("Temp streaming ID created:", tempId);
          setTempStreamingId(tempId);
        },
        () => {
          console.log("Session created successfully");
          // Clear temp ID when session is complete
          setTempStreamingId(null);
        },
        (error) => {
          console.error("Failed to create session:", error);
          setIsCreatingSession(false);
          setCreatingSessionPrompt("");
          setTempStreamingId(null);
        }
      );
    },
    [handleCreateAndStream]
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

  // Merge session data messages with streaming messages
  const displayMessages: Message[] = useMemo(() => {
    // If creating a new session and have tempId, show streaming messages from context
    if (isCreatingSession && tempStreamingId) {
      const tempMsgs = streaming.getStreamingMessages(tempStreamingId);
      if (tempMsgs.length > 0) {
        return tempMsgs;
      }
      // Return empty array if no messages yet (show loading state)
      return [];
    }

    // Check if the selected session is currently streaming
    if (selectedSessionId) {
      const streamingMsgs = streaming.getStreamingMessages(selectedSessionId);
      if (streamingMsgs && streamingMsgs.length > 0) {
        return streamingMsgs;
      }
    }

    // Default to session data messages
    return sessionData?.messages || [];
  }, [isCreatingSession, tempStreamingId, streaming, selectedSessionId, sessionData?.messages]);

  // Determine session title
  const displaySessionTitle = useMemo(() => {
    if (isCreatingSession && creatingSessionPrompt) {
      // Use the original prompt as title during creation
      return creatingSessionPrompt.length > 100
        ? creatingSessionPrompt.slice(0, 100) + "..."
        : creatingSessionPrompt;
    }
    return selectedSession?.first_message || undefined;
  }, [isCreatingSession, creatingSessionPrompt, selectedSession]);

  // Check if current view is streaming
  const isCurrentlyStreaming = useMemo(() => {
    if (isCreatingSession && tempStreamingId) {
      return streaming.isSessionStreaming(tempStreamingId);
    }
    if (selectedSessionId) {
      return streaming.isSessionStreaming(selectedSessionId);
    }
    return false;
  }, [isCreatingSession, tempStreamingId, selectedSessionId, streaming]);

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
          isProjectLoading={isProjectsLoading}
          isSessionLoading={isSessionsLoading}
          onSubmitPrompt={handleSubmitPrompt}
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
        sessionTitle={displaySessionTitle}
        projectName={selectedProject?.shortname}
        projectPath={selectedProjectPath}
        messages={displayMessages}
        isLoading={isSessionDataLoading || (isCreatingSession && displayMessages.length === 0)}
        error={sessionDetailError}
        onRetry={() => {
          void refetchSessionData();
        }}
        onSubmitPrompt={handleSubmitPrompt}
        isSendDisabled={!selectedSessionId && !isCreatingSession}
        isStreaming={isCurrentlyStreaming}
      />
    </div>
  );
};

export default Index;
