import { useMemo, useState, useEffect, useRef, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { Message } from "@/types/session";
import { CheckCircle, Clock, Circle } from "lucide-react";

export const getTodoStatusIcon = (status: string) => {
  switch (status) {
    case 'completed':
      return <CheckCircle size={16} className="text-green-500 flex-shrink-0" />;
    case 'in_progress':
      return <Clock size={16} className="text-blue-500 flex-shrink-0" />;
    case 'pending':
    default:
      return <Circle size={16} className="text-muted-foreground flex-shrink-0" />;
  }
};

// Session detail types for message content
export interface Todo {
  content: string;
  status: "completed" | "in_progress" | "pending";
  activeForm?: string;
}

interface ToolCallData {
  id: string;
  name: string;
  input: Record<string, unknown> | string;
  todos?: string;
}

interface DisplayMessage {
  id: string;
  role: "user" | "assistant";
  content?: string;
  toolCalls?: ToolCallData[];
}

interface ChatPanelProps {
  sessionTitle?: string;
  sessionId?: string;
  projectName?: string;
  projectPath?: string;
  messages?: Message[];
  isLoading?: boolean;
  isStreaming?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSendMessage?: (message: string) => Promise<void> | void;
  isSending?: boolean;
  isSendDisabled?: boolean;
  onSubmitPrompt?: (prompt: string, projectPath: string, sessionId: string,) => void;
}

const normalizeToolResult = (content: unknown): string => {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "text" in item && typeof item.text === "string") {
          return item.text;
        }
        try {
          return JSON.stringify(item);
        } catch {
          return String(item);
        }
      })
      .join("\n");
  }

  if (content && typeof content === "object") {
    if ("text" in content && typeof (content as { text?: string }).text === "string") {
      return (content as { text: string }).text;
    }
    try {
      return JSON.stringify(content, null, 2);
    } catch {
      return String(content);
    }
  }

  if (content === null || content === undefined) {
    return "";
  }

  return String(content);
};

// Get a concise preview of the tool input based on tool name
const getToolInputPreview = (toolCall: ToolCallData): string => {
  const name = (toolCall.name || "").toLowerCase();

  // Normalize input to object when possible
  let input: unknown = toolCall.input;
  if (typeof input === "string") {
    try {
      input = JSON.parse(input);
    } catch {
      // keep as string if not JSON
    }
  }

  const inputObj = (input && typeof input === "object") ? (input as Record<string, unknown>) : undefined;

  if (name === "read" || name === "edit" || name === "write") {
    const p = inputObj?.file_path ?? (inputObj as any)?.path;
    if (typeof p === "string" && p) return p;
  }

  if (name === "grep") {
    const p = inputObj?.path ?? (inputObj as any)?.file_path;
    if (typeof p === "string" && p) return p;
  }

  if (name === "bash") {
    const p = inputObj?.command;
    if (typeof p === "string" && p) return p;
  }

  if (name === "glob") {
    const p = inputObj?.pattern;
    if (typeof p === "string" && p) return p;
  }
  if (name === "task") {
    const p = inputObj?.description;
    if (typeof p === "string" && p) return p;
  }

  // Fallbacks
  if (typeof toolCall.input === "string") return toolCall.input;
  try {
    return JSON.stringify(toolCall.input);
  } catch {
    return String(toolCall.input ?? "");
  }
};

const stripSystemReminders = (text: string): string => {
  // Remove any <system-reminder>...</system-reminder> blocks (including newlines)
  try {
    return text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "");
  } catch {
    return text;
  }
};
const stripUserText = (text: string): string => {
  // Remove any <ide_selection>...</ide_selection> blocks (including newlines)
  console.log("stripUserText:\n", text);
  text = stripCommand(text.trim());
  console.log("stripUserText after stripCommand:", text);
  try {
    return text.replace(/<ide_selection>[\s\S]*?<\/ide_selection>/g, "");
  } catch {
    return text;
  }
};
const stripCommand = (text: string): string => {
  // Remove any <command-name>...</command-name> blocks (including newlines)
  // Remove any <local-command-stdout></local-command-stdout>.
  try {
    return text.replace(/<command-name>[\s\S]*?<\/command-name>/g, "")
              .replace(/<command-message>[\s\S]*?<\/command-message>/g, "")
              .replace(/<command-args>[\s\S]*?<\/command-args>/g, "")
              .replace(/<local-command-stdout>[\s\S]*?<\/local-command-stdout>/g, "")
              .trim();
  } catch {
    return text;
  }
};

const ToolCallDisplayTodoWrite = (toolCall: ToolCallData) => {
  // const [isExpanded, setIsExpanded] = useState(false);
  // const [isCodeExpanded, setIsCodeExpanded] = useState(false);
  const name = (toolCall.name || "");
  // Normalize input to object when possible
  let input: unknown = toolCall.input;
  if (typeof input === "string") {
    try {
      input = JSON.parse(input);
    } catch {
      // keep as string if not JSON
    }
  }

  const inputObj = (input && typeof input === "object") ? (input as Record<string, unknown>) : undefined;
  // console.log("ToolCallDisplayTodoWrite todos:", inputObj.todos);
 
  return name === "TodoWrite" ? (
    <div className="mt-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
      {(inputObj.todos as Todo[]).map((todo, idx: number) => (
        <div key={idx} className="flex items-start gap-1.5 md:gap-2 p-1.5 md:p-2 rounded bg-muted/30">
          {getTodoStatusIcon(todo.status)}
          <div className="flex-1 min-w-0">
            <div className="text-[11px] md:text-xs font-medium text-foreground break-words">{todo.content}</div>
            {todo.activeForm && todo.activeForm !== todo.content && (
              <div className="text-[11px] md:text-xs text-muted-foreground mt-0.5">执行中: {todo.activeForm}</div>
            )}
          </div>
        </div>
      ))}
    </div>
  ) : null;
}

const ToolCallDisplay = ({ toolCall, toolResponse }: { toolCall: ToolCallData; toolResponse?: string }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCodeExpanded, setIsCodeExpanded] = useState(false);

  const displayResponse = stripSystemReminders(toolResponse ?? "");
  const hasMultilineResponse = displayResponse.includes("\n");

  if (!toolResponse) {
    return (
      <div className="flex gap-2 md:gap-3 w-full">
        <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-2" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-sm text-foreground">
            <span className="font-medium">{toolCall.name}</span>
            <span className="text-muted-foreground font-mono text-xs truncate">{getToolInputPreview(toolCall)}</span>
          </div>
          <div className="mt-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            等待工具返回结果…
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2 md:gap-3 w-full">
      <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-2" />
      <div className="flex-1 min-w-0">
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <button className="flex items-center gap-2 text-sm hover:text-muted-foreground transition-colors group w-full">
              <span className="font-medium text-foreground">{toolCall.name}</span>
              <span className="text-muted-foreground font-mono text-xs truncate flex-1 min-w-0 text-left">
                {toolCall.name !== "TodoWrite" ? (
                  getToolInputPreview(toolCall)
                ) : null}
              </span>
              <ChevronDown className={`h-4 w-4 flex-shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
            </button>
          </CollapsibleTrigger>
          {toolCall.name === "TodoWrite" ? (
            ToolCallDisplayTodoWrite(toolCall)
          ) : null}
          <CollapsibleContent className="mt-3">
            <div className="bg-muted/30 rounded-lg border border-border overflow-hidden w-full">
              {hasMultilineResponse ? (
                <div className="w-full">
                  <div className="relative w-full overflow-hidden">
                    <div className="w-full overflow-x-auto">
                      <SyntaxHighlighter
                        language="typescript"
                        style={vscDarkPlus}
                        customStyle={{
                          margin: 0,
                          borderRadius: 0,
                          maxHeight: isCodeExpanded ? "none" : "200px",
                          overflow: isCodeExpanded ? "auto" : "hidden",
                          width: "100%",
                          fontSize: "0.875rem",
                        }}
                        wrapLongLines={false}
                        PreTag="div"
                      >
                        {displayResponse}
                      </SyntaxHighlighter>
                    </div>
                    {!isCodeExpanded && (
                      <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#1e1e1e] to-transparent pointer-events-none" />
                    )}
                  </div>
                  {hasMultilineResponse && (
                    <div className="flex justify-center border-t border-border bg-muted/50">
                      <button
                        onClick={() => setIsCodeExpanded(!isCodeExpanded)}
                        className="py-2 px-4 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                      >
                        {isCodeExpanded ? (
                          <>
                            <ChevronUp className="h-3 w-3" />
                            收起
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3 w-3" />
                            展开更多
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 text-sm text-foreground font-mono whitespace-pre-wrap break-words w-full overflow-x-auto">
                  {displayResponse}
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
};

export const ChatPanel = ({
  sessionTitle,
  sessionId,
  projectName,
  projectPath,
  messages,
  isLoading,
  isStreaming,
  error,
  onRetry,
  onSendMessage,
  isSending,
  isSendDisabled,
  onSubmitPrompt,
}: ChatPanelProps) => {
  const [reply, setReply] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when streaming or messages change
  useEffect(() => {
    if (isStreaming || (messages && messages.length > 0)) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isStreaming]);

  const { displayMessages, toolResponses } = useMemo(() => {
    if (!messages || messages.length === 0) {
      return { displayMessages: [] as DisplayMessage[], toolResponses: new Map<string, string>() };
    }

    const toolResponses = new Map<string, string>();

    // First pass: collect tool results
    messages.forEach((message) => {
      const content = message.message?.content;
      if (Array.isArray(content)) {
        content.forEach((item) => {
          if (item?.type === "tool_result") {
            toolResponses.set(item.tool_use_id, normalizeToolResult(item.content));
          }
        });
      }
    });

    // Second pass: build display messages
    const displayMessages = messages.reduce<DisplayMessage[]>((acc, message) => {
      if (message.type !== "user" && message.type !== "assistant") {
        return acc;
      }

      const base: DisplayMessage = {
        id: message.uuid || message.message?.id || `${message.timestamp}-${message.type}`,
        role: message.type,
      };

      const rawContent = message.message?.content;

      if (typeof rawContent === "string") {
        if (rawContent.trim().length > 0) {
          base.content = rawContent;
        }
      } else if (Array.isArray(rawContent)) {
        const textParts: string[] = [];
        const toolCalls: ToolCallData[] = [];

        rawContent.forEach((item) => {
          if (!item) return;

          switch (item.type) {
            case "text":
              const text = stripUserText(item.text?.trim());
              
              if (text) {
                textParts.push(text);
              }
              break;
            case "tool_use":
              toolCalls.push({
                id: item.id,
                name: item.name,
                input: item.input,
              });
              break;
            case "tool_result":
              toolResponses.set(item.tool_use_id, normalizeToolResult(item.content));
              break;
            default:
              if ("thinking" in item && typeof item.thinking === "string") {
                // Hide internal thinking content by default
                break;
              }
              if ("text" in item && typeof item.text === "string") {
                textParts.push(item.text);
              }
          }
        });

        if (textParts.length > 0) {
          base.content = textParts.join("\n\n");
        }
        if (toolCalls.length > 0) {
          base.toolCalls = toolCalls;
        }
      }

      if (base.content || (base.toolCalls && base.toolCalls.length > 0)) {
        acc.push(base);
      }
      return acc;
    }, []);

    return { displayMessages, toolResponses };
  }, [messages]);

  const inputDisabled = isStreaming || isSending;

  // const handleReplySubmit = async (event: FormEvent<HTMLFormElement>) => {
  //   event.preventDefault();
  //   const trimmed = reply.trim();
  //   if (!trimmed || !onSendMessage || isSendDisabled) {
  //     return;
  //   }

  //   try {
  //     await onSendMessage(trimmed);
  //     setReply("");
  //   } catch (err) {
  //     console.error("Failed to send message:", err);
  //   }
  // };

  const handleReplySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reply.trim() || !projectPath) return;
    onSubmitPrompt?.(reply.trim(), projectPath, sessionId);
  };

  const renderMessages = () => {
    if (isLoading) {
      return (
        <div className="space-y-6">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-muted-foreground">
          <p>加载会话记录时出错：{error}</p>
          {onRetry && (
            <Button variant="outline" onClick={onRetry}>
              重试
            </Button>
          )}
        </div>
      );
    }

    if (!sessionTitle && displayMessages.length === 0) {
      return (
        <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
          请选择左侧的一个会话，或发送新的需求开始协作。
        </div>
      );
    }

    if (displayMessages.length === 0) {
      return (
        <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
          {isStreaming ? (
            <p> 正在生成回复...</p>
          ) : (
            <p> 暂无聊天内容。</p>
          )}
        </div>
      );
    }

    return displayMessages.map((message) => (
      <div key={message.id} className="space-y-3 w-full max-w-full">
        {message.role === "user" && stripUserText(message.content) && (
          <div className="bg-muted/50 rounded-lg p-3 md:p-4 w-full max-w-4xl overflow-hidden">
            <div className="text-sm text-foreground prose prose-sm max-w-none dark:prose-invert
              [&>*]:max-w-full [&>*]:overflow-x-auto
              [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:whitespace-pre-wrap [&_pre]:break-all
              [&_code]:max-w-full [&_code]:break-all [&_code]:whitespace-pre-wrap
              [&_p]:break-words [&_p]:max-w-full [&_p]:overflow-wrap-anywhere
              [&>ul]:max-w-full [&>ol]:max-w-full
              overflow-x-auto">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
            </div>
          </div>
        )}

        {message.role === "assistant" && message.content && (
          <div className="flex gap-2 md:gap-3 w-full max-w-4xl">
            <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-2" />
            <div className="flex-1 min-w-0 text-sm text-foreground pt-0.5 prose prose-sm max-w-none dark:prose-invert
              [&>*]:max-w-full [&>*]:overflow-x-auto
              [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:whitespace-pre-wrap [&_pre]:break-all
              [&_code]:max-w-full [&_code]:break-all [&_code]:whitespace-pre-wrap
              [&_p]:break-words [&_p]:max-w-full [&_p]:overflow-wrap-anywhere
              [&>ul]:max-w-full [&>ol]:max-w-full
              overflow-x-auto">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
            </div>
          </div>
        )}

        {message.toolCalls?.map((toolCall) => (
          <ToolCallDisplay key={toolCall.id} toolCall={toolCall} toolResponse={toolResponses.get(toolCall.id)} />
        ))}
      </div>
    ));
  };

  return (
    <main className="flex-1 h-full flex flex-col bg-background min-w-0">
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-border flex-shrink-0">
        {sessionTitle ? (
          <div className="w-full">
            <button className="flex items-center gap-2 text-base md:text-lg font-medium text-foreground hover:text-muted-foreground transition-colors w-full">
              <span className="truncate flex-1 min-w-0 text-left">{sessionTitle}</span>
              {isStreaming ? (
                <Loader2 className="h-4 w-4 md:h-5 md:w-5 animate-spin text-accent flex-shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 md:h-5 md:w-5 flex-shrink-0" />
              )}
            </button>
          </div>
        ) : (
          <span className="text-base md:text-lg font-medium text-muted-foreground">尚未选择会话</span>
        )}
        {projectName && <p className="mt-1 text-xs text-muted-foreground truncate">{projectName}</p>}
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6 min-h-0">
        {renderMessages()}
        {/* Scroll anchor for auto-scroll */}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 md:p-6 border-t border-border flex-shrink-0">
        <form className="relative w-full max-w-4xl mx-auto" onSubmit={handleReplySubmit}>
          <input
            type="text"
            placeholder={inputDisabled ? "选择会话后即可继续对话…" : "Reply to Claude..."}
            className="w-full px-4 py-3 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all pr-12 disabled:opacity-60"
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            disabled={inputDisabled}
          />
          <Button
            type="submit"
            size="icon"
            variant="ghost"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-accent hover:bg-accent/80 disabled:opacity-60"
            disabled={inputDisabled || !reply.trim()}
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="text-lg">→</span>}
          </Button>
        </form>
      </div>
    </main>
  );
};
