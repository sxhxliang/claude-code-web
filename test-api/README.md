# Test API Server

本地测试 API 服务器，模拟 Claude Code 后端 API 的行为，用于前端开发和测试。

## 功能特性

- ✅ 完整的 REST API 端点
- ✅ SSE (Server-Sent Events) 流式传输
- ✅ 基于 mock 数据的真实模拟
- ✅ CORS 支持
- ✅ 自动生成 session ID
- ✅ 模拟延迟和流式行为

## 快速开始

### 启动服务器

```bash
bun run test-api/server.ts
```

服务器将在 `http://localhost:8521` 启动

### 测试端点

#### 1. 获取会话列表

```bash
curl http://localhost:8521/claude/sessions
```

可选参数：
- `project_path`: 按项目路径过滤

```bash
curl "http://localhost:8521/claude/sessions?project_path=/Users/test/projects/claude-code-web"
```

#### 2. 获取会话详情

```bash
curl http://localhost:8521/claude/sessions/851d587a-f76e-457e-ab5f-c790060fbdee
```

#### 3. 删除会话

```bash
curl -X DELETE http://localhost:8521/claude/sessions/851d587a-f76e-457e-ab5f-c790060fbdee
```

#### 4. 流式获取现有会话 (SSE)

```bash
curl -N http://localhost:8521/claude/execution-sessions/851d587a-f76e-457e-ab5f-c790060fbdee
```

可选参数：
- `from_line`: 从指定行开始流式传输

```bash
curl -N "http://localhost:8521/claude/execution-sessions/851d587a-f76e-457e-ab5f-c790060fbdee?from_line=5"
```

#### 5. 创建新执行会话 (SSE)

```bash
curl -X POST http://localhost:8521/sessions \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "测试提示词",
    "project_path": "/Users/test/projects/test",
    "executor": "claude"
  }' \
  -N
```

## API 端点详情

### GET /claude/sessions

获取所有会话列表

**Query Parameters:**
- `project_path` (optional): 项目路径过滤

**Response:**
```json
{
  "type": "sessions",
  "sessions": [
    {
      "id": "851d587a-f76e-457e-ab5f-c790060fbdee",
      "project_id": "test-project-1",
      "project_path": "/Users/test/projects/claude-code-web",
      "todo_data": [...],
      "created_at": 1234567890,
      "first_message": "提出3个新功能建议",
      "message_timestamp": "2025-10-15T07:11:17.375Z",
      "message_count": 15,
      "status": "completed",
      "total_duration": 45000
    }
  ]
}
```

### GET /claude/sessions/:id

获取指定会话的详细信息和消息历史

**Response:**
```json
{
  "type": "session_history",
  "session_id": "851d587a-f76e-457e-ab5f-c790060fbdee",
  "messages": [...]
}
```

### DELETE /claude/sessions/:id

删除指定会话

**Response:**
```json
{
  "success": true
}
```

### GET /claude/execution-sessions/:id (SSE)

流式获取现有会话的执行输出

**Query Parameters:**
- `from_line` (optional): 起始行号，默认为 0

**SSE Events:**

1. **session_info** - 会话信息
```json
{
  "type": "session_info",
  "session_id": "851d587a-f76e-457e-ab5f-c790060fbdee",
  "from_line": 0
}
```

2. **output** - 输出消息
```json
{
  "type": "output",
  "line": 1,
  "content": "{...}",
  "content_json": {...}
}
```

3. **completion** - 完成事件
```json
{
  "type": "completion",
  "success": true,
  "total_lines": 15
}
```

### POST /sessions (SSE)

创建新的执行会话并流式返回输出

**Request Body:**
```json
{
  "prompt": "你的提示词",
  "project_path": "/path/to/project",
  "executor": "claude",
  "model": 1
}
```

**SSE Events:**

1. **system init** - 系统初始化
```json
{
  "type": "output",
  "line": 0,
  "content_json": {
    "type": "system",
    "subtype": "init",
    "session_id": "new-uuid",
    "cwd": "/path/to/project",
    "tools": ["Read", "Write", "Bash", "Glob", "Grep"]
  }
}
```

2. **output** - 消息输出（同上）

3. **completion** - 完成事件（同上）

## 与前端集成

### 使用 StreamingService

```typescript
import { StreamingService } from "@/services/streaming";

const service = new StreamingService();

// 创建新会话
await service.start(
  {
    mode: "execution",
    request: {
      prompt: "测试提示词",
      project_path: "/path/to/project",
      executor: "claude",
    },
  },
  {
    onEvent: (event) => {
      console.log("SSE Event:", event);
    },
    onComplete: () => {
      console.log("Stream completed");
    },
    onError: (error) => {
      console.error("Stream error:", error);
    },
  }
);

// 流式获取现有会话
await service.start(
  {
    mode: "session",
    sessionId: "851d587a-f76e-457e-ab5f-c790060fbdee",
    fromLine: 0,
  },
  {
    onMessage: (message) => {
      console.log("Message:", message);
    },
    onComplete: () => {
      console.log("Stream completed");
    },
  }
);
```

## Mock 数据

服务器使用以下 mock 数据：
- `src/data/mock/session.json` - 会话消息数据
- 内置的 `mockSessions` 数组 - 会话列表数据

## 开发说明

### 修改 Mock 数据

编辑 `src/data/mock/session.json` 来修改返回的消息内容。

### 调整流式延迟

在 `server.ts` 中修改 `delay()` 调用的参数来调整流式传输的速度：

```typescript
await delay(500); // 毫秒
```

### 添加新端点

在 `server.ts` 的 `fetch` 函数中添加新的路由处理：

```typescript
if (path === "/your/new/endpoint" && req.method === "GET") {
  // 处理逻辑
  return new Response(JSON.stringify({ data: "..." }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
```

## 故障排除

### 端口已被占用

如果端口 8521 已被占用，修改 `server.ts` 中的 `PORT` 常量：

```typescript
const PORT = 8522; // 使用其他端口
```

同时需要更新前端代码中的 API 地址。

### CORS 错误

服务器已配置 CORS 允许所有来源。如果仍有问题，检查浏览器控制台的具体错误信息。

### SSE 连接中断

SSE 连接可能因为网络问题或超时而中断。前端应实现重连逻辑。

## 生产环境

⚠️ **警告**: 此服务器仅用于开发和测试，不应在生产环境中使用。生产环境应连接到真实的 Claude Code 后端 API。
