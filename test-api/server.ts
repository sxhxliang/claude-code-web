/**
 * Test API Server
 * Simulates the Claude Code backend API for local development
 */

import mockSessionData from "../src/data/mock/session.json";
import mockSessionSSEData from "../src/data/mock/b7721e43-5a5f-4d89-bd0d-285b3f84cacf.json"
import type { ApiSession } from "../src/types/session";

const PORT = 8521;

interface CreateSessionRequest {
  prompt: string;
  project_path: string;
  executor: string;
  model?: number;
}

// Mock sessions database
const mockSessions: ApiSession[] = [
  {
    id: "851d587a-f76e-457e-ab5f-c790060fbdee",
    project_id: "test-project-1",
    project_path: "/Users/test/projects/claude-code-web",
    todo_data: [
      { content: "Implement streaming service", status: "completed" },
      { content: "Add test API", status: "in_progress" },
      { content: "Write documentation", status: "pending" },
    ],
    created_at: Date.now() - 3600000,
    first_message: "提出3个新功能建议",
    message_timestamp: new Date(Date.now() - 3600000).toISOString(),
    message_count: 15,
    status: "completed",
    total_duration: 45000,
  },
  {
    id: "b7721e43-5a5f-4d89-bd0d-285b3f84cacf",
    project_id: "test-project-1",
    project_path: "/Users/test/projects/claude-code-web",
    todo_data: null,
    created_at: Date.now() - 7200000,
    first_message: "Fix streaming bug",
    message_timestamp: new Date(Date.now() - 7200000).toISOString(),
    message_count: 8,
    status: "ongoing",
    total_duration: null,
  },
];

// Helper to create SSE message
function createSSEMessage(data: any): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

// Helper to delay
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

Bun.serve({
  port: PORT,
  async fetch(req: Request) {
    const url = new URL(req.url);
    const path = url.pathname;

    // CORS headers
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    // Handle OPTIONS preflight
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // GET /claude/sessions - List all sessions
    if (path === "/claude/sessions" && req.method === "GET") {
      const projectPath = url.searchParams.get("project_path");

      let filteredSessions = mockSessions;
      if (projectPath) {
        filteredSessions = mockSessions.filter(
          (s) => s.project_path === projectPath
        );
      }

      return new Response(
        JSON.stringify({
          type: "sessions",
          sessions: filteredSessions,
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // GET /claude/projects/working-directories - Get sessions for a project
    if (
      path === "/claude/projects/working-directories" &&
      req.method === "GET"
    ) {
      return new Response(
        JSON.stringify({
          directories: [
            {
              conversationCount: 16,
              lastDate: "2025-10-21T16:36:16Z",
              path: "/Users/shihua/Code/AIAgent/claude-code-web",
              shortname: "AIAgent/claude-code-web",
            },
            {
              conversationCount: 33,
              lastDate: "2025-10-21T15:33:37Z",
              path: "/Users/shihua/Code/AIAgent/gpux",
              shortname: "AIAgent/gpux",
            },
            {
              conversationCount: 32,
              lastDate: "2025-10-21T14:58:45Z",
              path: "/Users/shihua/Code/AIAgent/claude-code-webui",
              shortname: "AIAgent/claude-code-webui",
            },
            {
              conversationCount: 21,
              lastDate: "2025-10-20T17:48:51Z",
              path: "/Users/shihua/Code/AIAgent/gpux/frpc_web",
              shortname: "gpux/frpc_web",
            },
            {
              conversationCount: 1,
              lastDate: "2025-10-20T13:33:03Z",
              path: "/Users/shihua/Code/AIAgent/gpux/frpc_demo",
              shortname: "gpux/frpc_demo",
            },
            {
              conversationCount: 2,
              lastDate: "2025-10-19T08:54:49Z",
              path: "/Users/shihua/Code/docs",
              shortname: "Code/docs",
            },
            {
              conversationCount: 26,
              lastDate: "2025-10-19T07:46:40Z",
              path: "/Users/shihua/Code/gpunexus.com",
              shortname: "Code/gpunexus.com",
            },
            {
              conversationCount: 11,
              lastDate: "2025-10-14T17:06:37Z",
              path: "/Users/shihua/Code/Rust-Project/gpux",
              shortname: "Rust-Project/gpux",
            },
            {
              conversationCount: 1,
              lastDate: "2025-10-14T15:43:51Z",
              path: "/Users/shihua/Code/AIAgent/cui",
              shortname: "AIAgent/cui",
            },
            {
              conversationCount: 12,
              lastDate: "2025-10-13T14:16:29Z",
              path: "/Users/shihua/Code/JADC2",
              shortname: "Code/JADC2",
            },
            {
              conversationCount: 30,
              lastDate: "2025-10-12T10:14:44Z",
              path: "/Users/shihua/Code/MaaS-web-new",
              shortname: "Code/MaaS-web-new",
            },
            {
              conversationCount: 22,
              lastDate: "2025-10-11T17:04:50Z",
              path: "/Users/shihua/Code/Rust-Project/ai-api-converter",
              shortname: "Rust-Project/ai-api-converter",
            },
            {
              conversationCount: 97,
              lastDate: "2025-10-11T16:29:55Z",
              path: "/Users/shihua/Code/Rust-Project/ai-api-converter/converter_services",
              shortname: "ai-api-converter/converter_services",
            },
            {
              conversationCount: 2,
              lastDate: "2025-10-11T02:07:12Z",
              path: "/Users/shihua",
              shortname: "Users/shihua",
            },
            {
              conversationCount: 30,
              lastDate: "2025-10-10T17:30:48Z",
              path: "/Users/shihua/Code/MCP_project/mcp-access-point",
              shortname: "MCP_project/mcp-access-point",
            },
            {
              conversationCount: 16,
              lastDate: "2025-10-08T18:49:08Z",
              path: "/opt/homebrew/lib/node_modules/@anthropic-ai/claude-code",
              shortname: "@anthropic-ai/claude-code",
            },
            {
              conversationCount: 27,
              lastDate: "2025-10-06T17:22:15Z",
              path: "/Users/shihua/Code/lovable-project-jadc2",
              shortname: "Code/lovable-project-jadc2",
            },
            {
              conversationCount: 4,
              lastDate: "2025-10-05T06:23:22Z",
              path: "/Users/shihua/Code/Rust-Project/Code-Interpreter",
              shortname: "Rust-Project/Code-Interpreter",
            },
            {
              conversationCount: 3,
              lastDate: "2025-10-04T09:19:49Z",
              path: "/Users/shihua/Code/Rust-Project/coro-code",
              shortname: "Rust-Project/coro-code",
            },
          ],
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // GET /claude/sessions/:id - Get session details
    if (path.match(/^\/claude\/sessions\/[^/]+$/) && req.method === "GET") {
      const sessionId = path.split("/").pop();
      const session = mockSessions.find((s) => s.id === sessionId);

      if (!session) {
        return new Response(JSON.stringify({ error: "Session not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(
        JSON.stringify({
          type: "session_history",
          session_id: sessionId,
          messages: (mockSessionData as any).messages || [],
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // DELETE /claude/sessions/:id - Delete session
    if (path.match(/^\/claude\/sessions\/[^/]+$/) && req.method === "DELETE") {
      const sessionId = path.split("/").pop();
      const index = mockSessions.findIndex((s) => s.id === sessionId);

      if (index === -1) {
        return new Response(JSON.stringify({ error: "Session not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      mockSessions.splice(index, 1);

      return new Response(JSON.stringify({ success: true }), {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      });
    }

    // GET /sessions/:id - Stream existing session (SSE)
    if (
      path.match(/^\/sessions\/[^/]+$/) &&
      req.method === "GET"
    ) {
      const sessionId = path.split("/").pop();
      const fromLine = parseInt(url.searchParams.get("from_line") || "0");

      const messages = (mockSessionSSEData as any).messages || [];

      const stream = new ReadableStream({
        async start(controller) {
          const encoder = new TextEncoder();

          // Send session info
          controller.enqueue(
            encoder.encode(
              createSSEMessage({
                type: "session_info",
                session_id: sessionId,
                from_line: fromLine,
              })
            )
          );

          // Stream messages
          for (let i = fromLine; i < messages.length; i++) {
            await delay(500); // Simulate streaming delay

            const message = messages[i];
            controller.enqueue(
              encoder.encode(
                createSSEMessage({
                  type: "output",
                  line: i,
                  content: JSON.stringify(message),
                  content_json: message,
                })
              )
            );
          }

          // Send completion
          controller.enqueue(
            encoder.encode(
              createSSEMessage({
                type: "completion",
                success: true,
                total_lines: messages.length,
              })
            )
          );

          controller.close();
        },
      });

      return new Response(stream, {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // POST /sessions - Create new execution session (SSE)
    if (path === "/sessions/" && req.method === "POST") {
      const body = (await req.json()) as CreateSessionRequest;
      const newSessionId = crypto.randomUUID();

      const stream = new ReadableStream({
        async start(controller) {
          const encoder = new TextEncoder();

          // Send system init event
          await delay(100);
          controller.enqueue(
            encoder.encode(
              createSSEMessage({
                type: "output",
                line: 0,
                content: JSON.stringify({
                  type: "system",
                  subtype: "init",
                  uuid: crypto.randomUUID(),
                  session_id: newSessionId,
                  cwd: body.project_path,
                  tools: ["Read", "Write", "Bash", "Glob", "Grep"],
                }),
                content_json: {
                  type: "system",
                  subtype: "init",
                  uuid: crypto.randomUUID(),
                  session_id: newSessionId,
                  cwd: body.project_path,
                  tools: ["Read", "Write", "Bash", "Glob", "Grep"],
                },
              })
            )
          );

          // Add new session to mock database
          mockSessions.unshift({
            id: newSessionId,
            project_id: "test-project-1",
            project_path: body.project_path,
            todo_data: null,
            created_at: Date.now(),
            first_message: body.prompt,
            message_timestamp: new Date().toISOString(),
            message_count: 0,
            status: "ongoing",
            total_duration: null,
          });

          // Stream mock messages
          const messages = (mockSessionSSEData as any).messages || [];
          for (let i = 0; i < Math.min(10, messages.length); i++) {
            await delay(2000);

            const message = messages[i];
            controller.enqueue(
              encoder.encode(
                createSSEMessage({
                  type: "output",
                  line: i + 1,
                  content: JSON.stringify(message),
                  content_json: message,
                })
              )
            );
          }

          // Send completion
          await delay(500);
          controller.enqueue(
            encoder.encode(
              createSSEMessage({
                type: "completion",
                success: true,
                total_lines: 6,
              })
            )
          );

          // Update session status
          const session = mockSessions.find((s) => s.id === newSessionId);
          if (session) {
            session.status = "completed";
            session.message_count = 5;
            session.total_duration = 5000;
          }

          controller.close();
        },
      });

      return new Response(stream, {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // 404 for unknown routes
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  },
});

console.log(`🚀 Test API Server running at http://localhost:${PORT}`);
console.log(`\nAvailable endpoints:`);
console.log(`  GET    /claude/sessions`);
console.log(`  GET    /claude/sessions/:id`);
console.log(`  DELETE /claude/sessions/:id`);
console.log(`  GET    /sessions/:id (SSE)`);
console.log(`  POST   /sessions (SSE)`);
