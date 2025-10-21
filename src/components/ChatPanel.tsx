import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface ToolCall {
  id: string;
  type: string;
  function: {
    name: string;
    arguments: string;
  };
}

interface Message {
  role: "user" | "assistant" | "tool";
  content: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

// Sample messages following the JSONL structure
const sampleMessages: Message[] = [
  {
    role: "user",
    content: "round subscription discounts down to nearest dollar",
  },
  {
    role: "assistant",
    content: "I'll get right on that!",
  },
  {
    role: "assistant",
    content: "",
    tool_calls: [
      {
        id: "toolu_01QF9zxouoZD1riZ2crvgAEQ",
        type: "function",
        function: {
          name: "Grep",
          arguments: '{"pattern":"discount"}',
        },
      },
    ],
  },
  {
    role: "tool",
    content: "Found in pricing_utils.ts:\nconst calculateDiscount = (price: number) => {\n  return price * 0.15; // 15% discount\n};",
    tool_call_id: "toolu_01QF9zxouoZD1riZ2crvgAEQ",
  },
  {
    role: "assistant",
    content: "",
    tool_calls: [
      {
        id: "toolu_01BQA3yeK5FnAwKrnWybZRLG",
        type: "function",
        function: {
          name: "Read",
          arguments: '{"file_path":"pricing_utils.ts"}',
        },
      },
    ],
  },
  {
    role: "tool",
    content: "export const calculateDiscount = (price: number): number => {\n  const discount = price * 0.15;\n  return discount; // Need to round to nearest dollar\n};\n\nexport const applySubscriptionDiscount = (basePrice: number) => {\n  const discountAmount = calculateDiscount(basePrice);\n  return basePrice - discountAmount;\n};",
    tool_call_id: "toolu_01BQA3yeK5FnAwKrnWybZRLG",
  },
  {
    role: "assistant",
    content: "I've found the logic for computing subscription discounts. Let me make that change.",
  },
  {
    role: "assistant",
    content: "",
    tool_calls: [
      {
        id: "toolu_01Edit123",
        type: "function",
        function: {
          name: "Edit",
          arguments: '{"file_path":"pricing_utils.ts","changes":"Round discount to nearest dollar"}',
        },
      },
    ],
  },
  {
    role: "tool",
    content: "export const calculateDiscount = (price: number): number => {\n  const discount = price * 0.15;\n  return Math.round(discount); // Rounded to nearest dollar\n};\n\nexport const applySubscriptionDiscount = (basePrice: number) => {\n  const discountAmount = calculateDiscount(basePrice);\n  return basePrice - discountAmount;\n};",
    tool_call_id: "toolu_01Edit123",
  },
  {
    role: "user",
    content: "don't forget to **write tests**",
  },
  {
    role: "assistant",
    content: "Good idea! Let me see if there are any existing tests",
  },
  {
    role: "assistant",
    content: "",
    tool_calls: [
      {
        id: "toolu_01Test456",
        type: "function",
        function: {
          name: "Grep",
          arguments: '{"pattern":"test"}',
        },
      },
    ],
  },
  {
    role: "tool",
    content: "Found test files:\n- src/tests/pricing.test.ts\n- src/tests/utils.test.ts",
    tool_call_id: "toolu_01Test456",
  },
];

const ToolCallDisplay = ({ toolCall, toolResponse }: { toolCall: ToolCall; toolResponse?: Message }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCodeExpanded, setIsCodeExpanded] = useState(false);

  const parseArguments = (args: string) => {
    try {
      const parsed = JSON.parse(args);
      return Object.entries(parsed)
        .map(([key, value]) => `${key}: ${value}`)
        .join(", ");
    } catch {
      return args;
    }
  };

  const hasCode = toolResponse?.content && toolResponse.content.includes("\n");

  return (
    <div className="flex gap-3 max-w-3xl">
      <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-2"></div>
      <div className="flex-1">
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <button className="flex items-center gap-2 text-sm hover:text-muted-foreground transition-colors group">
              <span className="font-medium text-foreground">{toolCall.function.name}</span>
              <span className="text-muted-foreground font-mono text-xs">
                {parseArguments(toolCall.function.arguments)}
              </span>
              {toolResponse && (
                <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
              )}
            </button>
          </CollapsibleTrigger>
          
          {toolResponse && (
            <CollapsibleContent className="mt-3">
              <div className="bg-muted/30 rounded-lg border border-border overflow-hidden">
                {hasCode ? (
                  <div>
                    <div className="relative">
                      <SyntaxHighlighter
                        language="typescript"
                        style={vscDarkPlus}
                        customStyle={{
                          margin: 0,
                          borderRadius: 0,
                          maxHeight: isCodeExpanded ? "none" : "200px",
                          overflow: isCodeExpanded ? "auto" : "hidden",
                        }}
                        wrapLongLines
                      >
                        {toolResponse.content}
                      </SyntaxHighlighter>
                      {!isCodeExpanded && (
                        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#1e1e1e] to-transparent pointer-events-none" />
                      )}
                    </div>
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
                  </div>
                ) : (
                  <div className="p-3 text-sm text-foreground font-mono">
                    {toolResponse.content}
                  </div>
                )}
              </div>
            </CollapsibleContent>
          )}
        </Collapsible>
      </div>
    </div>
  );
};

export const ChatPanel = () => {
  // Build a map of tool_call_id to tool responses
  const toolResponseMap = new Map<string, Message>();
  sampleMessages.forEach((msg) => {
    if (msg.role === "tool" && msg.tool_call_id) {
      toolResponseMap.set(msg.tool_call_id, msg);
    }
  });

  return (
    <main className="flex-1 h-full flex flex-col bg-background">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <button className="flex items-center gap-2 text-lg font-medium text-foreground hover:text-muted-foreground transition-colors">
          Round subscription amounts to dollar
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {sampleMessages.map((message, index) => {
          // Skip tool messages as they are rendered within ToolCallDisplay
          if (message.role === "tool") return null;

          return (
            <div key={index}>
              {message.role === "user" && (
                <div className="bg-muted/50 rounded-lg p-4 max-w-3xl">
                  <div className="text-sm text-foreground prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                </div>
              )}

              {message.role === "assistant" && message.content && (
                <div className="flex gap-3 max-w-3xl">
                  <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-2"></div>
                  <p className="text-sm text-foreground pt-0.5">{message.content}</p>
                </div>
              )}

              {message.role === "assistant" &&
                message.tool_calls?.map((toolCall) => (
                  <ToolCallDisplay
                    key={toolCall.id}
                    toolCall={toolCall}
                    toolResponse={toolResponseMap.get(toolCall.id)}
                  />
                ))}
            </div>
          );
        })}
      </div>

      {/* Input */}
      <div className="p-6 border-t border-border">
        <div className="relative max-w-3xl">
          <input
            type="text"
            placeholder="Reply to Claude..."
            className="w-full px-4 py-3 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all pr-12"
          />
          <Button
            size="icon"
            variant="ghost"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-accent hover:bg-accent/80"
          >
            <span className="text-lg">→</span>
          </Button>
        </div>
      </div>
    </main>
  );
};
