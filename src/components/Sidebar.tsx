import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Github, Cloud, Plus, Loader2 } from "lucide-react";
import { WorkingDirectory } from "@/services/workingDirectories";
import { formatRelativeTime } from "@/utils/date";

export interface SidebarSession {
  id: string;
  title: string;
  repository: string;
  status: "active" | "answered" | "open";
  createdAtLabel?: string;
  messageCount?: number;
  isStreaming?: boolean;
  streamingMessageCount?: number;
}

interface SidebarProps {
  projects: WorkingDirectory[];
  selectedProjectPath?: string;
  onProjectSelect: (path: string) => void;
  sessions: SidebarSession[];
  selectedSessionId?: string;
  onSessionSelect: (sessionId: string) => void;
  onSubmitPrompt?: (prompt: string, projectPath: string, sessionId: string) => void;
  isProjectLoading?: boolean;
  isSessionLoading?: boolean;
}

export const Sidebar = ({
  projects,
  selectedProjectPath,
  onProjectSelect,
  sessions,
  selectedSessionId,
  onSessionSelect,
  onSubmitPrompt,
  isProjectLoading,
  isSessionLoading,
}: SidebarProps) => {
  const [prompt, setPrompt] = useState("");

  const selectedProject = useMemo(
    () => projects.find((project) => project.path === selectedProjectPath),
    [projects, selectedProjectPath]
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!prompt.trim() || !selectedProjectPath) return;
    onSubmitPrompt?.(prompt.trim(), selectedProjectPath, null);
    setPrompt("");
  };

  return (
    <aside className="w-full h-full bg-background border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-foreground">Claude Code</h1>
            <Badge variant="secondary" className="text-xs font-normal">
              Research preview
            </Badge>
          </div>
        </div>

        {/* Input */}
        <form className="relative mb-4" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Ask Claude to write code..."
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            className="w-full px-4 py-3 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all pr-12"
          />
          <Button
            type="submit"
            size="icon"
            variant="ghost"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-accent hover:bg-accent/80 disabled:opacity-60"
            disabled={!prompt.trim() || !selectedProjectPath}
          >
            <span className="text-lg">→</span>
          </Button>
        </form>

        {/* Repository & Cloud */}
        <div className="flex gap-2">
          <Select value={selectedProjectPath} onValueChange={onProjectSelect} disabled={isProjectLoading || projects.length === 0}>
            <SelectTrigger className="flex-1 justify-start gap-2 font-normal">
              <Github className="h-4 w-4" />
              <SelectValue placeholder={isProjectLoading ? "Loading projects..." : "选择项目"} />
            </SelectTrigger>
            <SelectContent>
              {projects.map((project) => (
                <SelectItem key={project.path} value={project.path}>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm">{project.shortname}</span>
                    <span className="text-xs text-muted-foreground">
                      {project.conversationCount} 会话
                    </span>
                  </div>
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        {/* <Button variant="outline" className="gap-2 font-normal">
          <Cloud className="h-4 w-4" />
          <span className="text-sm">Cloud</span>
        </Button> */}
      </div>
      {selectedProject && (
        <p className="mt-2 text-xs text-muted-foreground">
          最近活动 {formatRelativeTime(new Date(selectedProject.lastDate))}
        </p>
      )}
    </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-muted-foreground">Sessions</h2>
            <span className="text-sm text-muted-foreground">
              {isSessionLoading ? "加载中…" : `${sessions.length} 个`}
            </span>
          </div>

          <div className="space-y-1">
            {isSessionLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="p-3 border border-border/60 rounded-lg">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))
            ) : sessions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                没有找到会话，尝试发送一个新的指令吧。
              </div>
            ) : (
              sessions.map((session) => {
                const isActive = session.id === selectedSessionId;
                return (
                  <button
                    key={session.id}
                    onClick={() => onSessionSelect(session.id)}
                    className={`w-full text-left p-3 rounded-lg transition-all group ${
                      isActive ? "bg-card border border-border" : "hover:bg-muted/50"
                    } ${session.isStreaming ? "border-accent/50" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {session.isStreaming && (
                          <Loader2 className="h-3 w-3 text-accent animate-spin flex-shrink-0" />
                        )}
                        <h3 className="text-sm font-medium text-foreground flex-1 line-clamp-1 break-words">
                          {session.title}
                        </h3>
                      </div>
                      {isActive && !session.isStreaming && (
                        <Plus className="h-4 w-4 text-accent opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                      )}
                      {session.isStreaming && (
                        <Badge variant="outline" className="text-xs border-accent text-accent flex-shrink-0">
                          Streaming
                        </Badge>
                      )}
                      {!session.isStreaming && session.status === "answered" && (
                        <Badge variant="outline" className="text-xs border-info text-info flex-shrink-0">
                          Answered
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground flex-1 line-clamp-1">
                        {session.repository}
                      </p>
                      {session.isStreaming && session.streamingMessageCount > 0 && (
                        <span className="text-xs text-accent whitespace-nowrap">
                          {session.streamingMessageCount} msgs
                        </span>
                      )}
                      {!session.isStreaming && session.status === "open" && (
                        <Badge className="text-xs bg-success hover:bg-success text-success-foreground">
                          Open
                        </Badge>
                      )}
                      {!session.isStreaming && session.createdAtLabel && (
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {session.createdAtLabel}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
