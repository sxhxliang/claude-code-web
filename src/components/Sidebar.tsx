import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Github, Cloud, Plus } from "lucide-react";

interface Session {
  id: string;
  title: string;
  repository: string;
  status?: "active" | "answered" | "open";
  stats?: { additions: number; deletions: number };
}

const sessions: Session[] = [
  {
    id: "1",
    title: "Round subscription amounts to dollar",
    repository: "acme/tea-sales",
    status: "active",
  },
  {
    id: "2",
    title: "Add real-time inventory tracking",
    repository: "acme/tea-sales",
  },
  {
    id: "3",
    title: "Tax calculation details",
    repository: "acme/tea-sales",
    status: "answered",
  },
  {
    id: "4",
    title: "Add fall welcome banner",
    repository: "acme/mobile-tea",
    status: "open",
    stats: { additions: 263, deletions: 11 },
  },
];

export const Sidebar = () => {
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
        <div className="relative mb-4">
          <input
            type="text"
            placeholder="Ask Claude to write code..."
            className="w-full px-4 py-3 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all"
          />
          <Button
            size="icon"
            variant="ghost"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-accent hover:bg-accent/80"
          >
            <span className="text-lg">→</span>
          </Button>
        </div>

        {/* Repository & Cloud */}
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 justify-start gap-2 font-normal">
            <Github className="h-4 w-4" />
            <span className="text-sm">acme/tea-sales</span>
          </Button>
          <Button variant="outline" className="gap-2 font-normal">
            <Cloud className="h-4 w-4" />
            <span className="text-sm">Cloud</span>
          </Button>
        </div>
      </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-muted-foreground">Sessions</h2>
            <button className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Active ∨
            </button>
          </div>

          <div className="space-y-1">
            {sessions.map((session) => (
              <button
                key={session.id}
                className={`w-full text-left p-3 rounded-lg transition-all group ${
                  session.status === "active"
                    ? "bg-card border border-border"
                    : "hover:bg-muted/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="text-sm font-medium text-foreground flex-1">
                    {session.title}
                  </h3>
                  {session.status === "active" && (
                    <Plus className="h-4 w-4 text-accent opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                  {session.status === "answered" && (
                    <Badge variant="outline" className="text-xs border-info text-info">
                      Answered
                    </Badge>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{session.repository}</p>
                  {session.stats && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-success font-medium">
                        +{session.stats.additions}
                      </span>
                      <span className="text-xs text-destructive font-medium">
                        -{session.stats.deletions}
                      </span>
                      <Badge className="text-xs bg-success hover:bg-success text-success-foreground">
                        Open
                      </Badge>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
