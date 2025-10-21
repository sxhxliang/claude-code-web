
{
    "content": "{\"type\":\"system\",\"subtype\":\"init\",\"cwd\":\"/Users/shihua/Code/AIAgent/claude-code-web\",\"session_id\":\"dd68b140-3d05-4f98-a608-93d3c2c2ec5b\",\"tools\":[\"Task\",\"Bash\",\"Glob\",\"Grep\",\"ExitPlanMode\",\"Read\",\"Edit\",\"Write\",\"NotebookEdit\",\"WebFetch\",\"TodoWrite\",\"WebSearch\",\"BashOutput\",\"KillShell\",\"Skill\",\"SlashCommand\"],\"mcp_servers\":[],\"model\":\"claude-sonnet-4-5-20250929\",\"permissionMode\":\"bypassPermissions\",\"slash_commands\":[\"compact\",\"context\",\"cost\",\"init\",\"output-style:new\",\"pr-comments\",\"release-notes\",\"todos\",\"review\",\"security-review\"],\"apiKeySource\":\"none\",\"claude_code_version\":\"2.0.24\",\"output_style\":\"default\",\"agents\":[\"general-purpose\",\"statusline-setup\",\"output-style-setup\",\"Explore\"],\"skills\":[],\"uuid\":\"9e26db03-fc40-485a-a9f9-cb55a2ff0aaa\"}",
    "content_json": {
        "type": "system",
        "subtype": "init",
        "cwd": "/Users/shihua/Code/AIAgent/claude-code-web",
        "session_id": "dd68b140-3d05-4f98-a608-93d3c2c2ec5b",
        "tools": [
            "Task",
            "Bash",
            "Glob",
            "Grep",
            "ExitPlanMode",
            "Read",
            "Edit",
            "Write",
            "NotebookEdit",
            "WebFetch",
            "TodoWrite",
            "WebSearch",
            "BashOutput",
            "KillShell",
            "Skill",
            "SlashCommand"
        ],
        "mcp_servers": [],
        "model": "claude-sonnet-4-5-20250929",
        "permissionMode": "bypassPermissions",
        "slash_commands": [
            "compact",
            "context",
            "cost",
            "init",
            "output-style:new",
            "pr-comments",
            "release-notes",
            "todos",
            "review",
            "security-review"
        ],
        "apiKeySource": "none",
        "claude_code_version": "2.0.24",
        "output_style": "default",
        "agents": [
            "general-purpose",
            "statusline-setup",
            "output-style-setup",
            "Explore"
        ],
        "skills": [],
        "uuid": "9e26db03-fc40-485a-a9f9-cb55a2ff0aaa"
    },
    "line": 1,
    "type": "output"
}


根据本设计文档完成API和前端UI界面的集成显示

# Claude Code 设计文档

本文档基于提供的 UI 截图和 API 文档，分析和推导 AI 编程助手 "Claude Code" 的设计。

## 1. 概述 (Overview)

Claude Code 是一个 AI 编程助手，目前处于研究预览阶段。其核心功能是通过一个交互式的、类似聊天的主界面，帮助开发者理解、修改和编写代码。它与本地的多个代码库（如 `acme/tea-sales`）深度集成，AI 具备自主规划和执行多步骤任务（如搜索、读取、编辑文件）的能力，并且允许用户在其执行过程中进行干预和指导。

## 2. 核心组件 (Core Components)

根据 UI 截图，系统分为两个主要面板：
 
* **会话列表 (左侧面板):**
    * 管理多个独立的编码任务或“会话” (Sessions)。
    * UI 显示了一个项目选择器（当前为 `acme/tea-sales`），通过3.1. 加载项目列表获得。
    * 每个会话与一个代码库关联。
    * 会话具有不同状态，如 `Active` (当前活动)、`Answered` (已回答)、`Open` (进行中)。（这个待定）
    * `Open` 状态旁边的 `+263 -11` 标记强烈暗示系统与 Git 版本控制系统集成，显示了与该任务相关的代码变更（Diff）。

* **交互面板 (右侧面板):**
    * 这是活动会话的实时日志和交互界面，可以3.5. 查看历史会话详情。
    * 展示了“用户指令 -> AI 规划与执行 -> 用户跟进 -> AI 调整计划”的完整流程。
    * **AI 能力:** AI 不仅仅是生成代码，它能执行具体的操作，如 `Grep` (搜索代码)、`Read` (阅读文件)、`Edit` (编辑文件) 和 `Scheming...` (规划中)。

## 3. 功能流程与 API 映射 (Functional Flow & API Mapping)

结合 UI 行为和 API 文档，我们可以推导出以下核心工作流程：

### 3.1. 加载项目列表

* **UI 行为:** 用户打开应用时，系统需要获取所有已知的项目（代码库）列表，以填充项目选择器（截图中显示 `acme/tea-sales` 的位置）。
* **API 调用:** 客户端调用 `GET /claude/projects/working-directories`。
* **响应处理:**
    * API 返回一个 `directories` 数组，包含所有项目。
    * 客户端使用此列表填充项目选择 UI。`directory.shortname`（例如 "AIAgent/gpux"）将作为显示名称（对应 UI 中的 `acme/tea-sales`）。
    * `directory.path`（例如 "/Users/shihua/Code/AIAgent/gpux"）被存储，用于后续 API 调用中的 `project_path` 或 `projectPath` 参数。
    * `lastDate` 和 `conversationCount` 可用于在 UI 中显示附加信息，如最后活动时间或会话总数。

### 3.2. 加载和显示会话列表

* **UI 行为:** 用户从项目列表中选择一个项目后（例如 `acme/tea-sales`），左侧面板会显示该项目的所有历史会话和当前会话。
* **API 调用:** 客户端调用 `GET /claude/sessions`，并使用 `projectPath` 参数进行过滤。
* **请求示例:** `curl "http://localhost:8521/claude/sessions?projectPath=/path/to/acme/tea-sales"`。
* **数据映射:**
    * API 返回的 `sessions` 数组用于填充左侧列表。
    * `session.first_message` (如 "Round subscription amounts to dollar") 作为会话标题。
    * `session.project_path` 确认会话属于所选项目。
    * `session.status` (如 `'completed'`, `'ongoing'`) 对应 UI 中的 `Answered`, `Active` 等状态。

### 3.3. 启动一个新会话（或发送第一条消息）

* **UI 行为:** 用户在提示框中输入第一个指令，例如 "Round subscription amounts to dollar"。
* **API 调用:** 客户端发起 `POST /sessions` 请求。
* **请求参数:**
    * `prompt`: "Round subscription amounts to dollar"
    * `project_path`: "/path/to/acme/tea-sales" (从 3.1 步获取的路径)
    * `executor`: "Claude Code" (指定使用 Claude Code 代理)
* **响应处理:**
    * 服务器返回 `text/event-stream` (SSE) 响应。
    * **`session_info` 事件:** 客户端收到 `{"type":"session_info","session_id":"..."}`，获知新会话的 ID。
    * **`output` 事件:** 客户端持续接收 `{"type":"output","content":"..."}` 事件。这些 `content` 构成了 AI 的实时反馈，如 "I'll get right on that!"、"• Grep discount"、"• Read pricing_utils.ts" 等。UI 将这些事件格式化后显示在右侧面板。

### 3.4. 在活动会话中跟进（发送后续消息）

* **UI 行为:** 在 AI 执行或规划（`Scheming...`）时，用户输入了补充指令，如 "don't forget to write tests"。
* **API 调用:** 客户端**再次**发起 `POST /sessions` 请求，但这次使用 `resume` 参数来延续现有会话。
* **请求参数:**
    * `prompt`: "don't forget to write tests"
    * `project_path`: (与当前会话相同)
    * `executor`: "Claude Code"
    * `resume`: "{session_id}" (使用 3.3 中获取的 session_id)
* **响应处理:**
    * 服务器在同一会话上下文中处理新 `prompt`，并返回一个新的 SSE 流。
    * 客户端接收新的 `output` 事件，如 "Good idea! Let me see..."、"• Grep test"，并追加到右侧面板。

### 3.5. 查看历史会话详情

* **UI 行为:** 用户点击左侧面板中的一个非活动会话 (如 "Tax calculation details")。
* **API 调用:** 客户端调用 `GET /claude/sessions/{session_id}` 来获取该会话的完整历史记录。
* **响应处理:**
    * API 返回包含 `messages` 数组的 JSON。
    * UI 使用此数组一次性渲染整个会话历史到右侧面板。

### 3.6. 断线重连（流式）

* **UI 行为:** 如果用户在会话（如 3.3 或 3.4）的 SSE 流传输期间断开连接（例如刷新页面）。
* **API 调用:** 客户端可以调用 `GET /sessions/{session_id}?from_line=0` (注意：这是根 `/sessions` 端点，而非 `/claude/sessions`)。
* **请求参数:**
    * `session_id`: 正在进行的 session ID，就是3.3. 启动一个新会话，第一条消息的获得的新会话的 ID,。
    * `from_line`: 客户端已收到的最后一行行号，用于从断点处恢复。
* **响应处理:** 客户端重新开始接收 SSE 流，确保不会丢失 AI 的执行步骤。

## 4. 数据模型 (Data Models)

### 4.1. 项目工作目录 (Project Working Directory)

(基于 `GET /claude/projects/working-directories`)

* `path` (string): 项目的完整文件系统路径。
* `shortname` (string): 用于 UI 显示的短名称（例如 "AIAgent/gpux"）。
* `lastDate` (string): ISO 8601 格式的时间戳，表示最近的活动。
* `conversationCount` (number): 该项目中的会话总数。

### 4.2. 会话 (Session) - 历史与列表

(基于 `GET /claude/sessions`)

* `id` (string): 会话的唯一标识符。
* `project_path` (string): 会话关联的项目路径。
* `first_message` (string): 用户发起会话的第一个提示。
* `status` (string): 会话状态 (`'completed'`, `'ongoing'`, `'pending'`)。
* `message_count` (number): 会话中的消息总数。
* `created_at` (number): 创建时间戳。

### 4.3. 会话执行 (Session Execution) - 实时流

(基于 `POST /sessions` 和 `GET /sessions/{session_id}`)

这是一个 `text/event-stream`，包含以下事件类型：

* **Session Info:** `{"type":"session_info","session_id":"..."}`
    * 在会话开始时发送，用于标识会话。
* **Output:** `{"type":"output","line":<number>,"content":"..."}`
    * AI 代理的实时输出。这**不是**原始的 shell `stdout`，而是格式化的 AI 思考步骤（如 "Grep discount"）或确认信息（如 "I'll get right on that!"）。
* **Completion:** `{"type":"completion","success":true/false,...}`
    * 表示一个 `prompt` 已经执行完毕。

## 5. 总结与分析

1.  **项目为先，会话为后:** 新增的 `GET /claude/projects/working-directories` API 明确了应用的工作流程：用户首先看到并选择一个*项目*，然后才能查看或创建该项目的*会话*（通过 `GET /claude/sessions?projectPath=...` 实现）。
2.  **UI 任务导向，API 执行导向:** UI 将 "Session" 展现为一个长期的、可延续的*任务*。而 API 将 "Session" 实现为一系列由 `prompt` 触发、通过 `resume` 参数串联起来的*执行流*。
3.  **实时交互的实现:** 交互式 UI (用户中途输入 "don't forget tests") 与 API (使用 `resume` 参数提交新 `prompt`) 完美契合。
4.  **数据流的分离:**
    * `GET /claude/projects/working-directories` 和 `GET /claude/sessions` 提供了对*历史数据*（项目列表和会话列表）的快速访问。
    * `POST /sessions` 和 `GET /sessions/{session_id}` 专注于*实时执行*和流式响应（SSE）。
    * 这种设计将“历史查询”和“实时命令”分离开，设计清晰。