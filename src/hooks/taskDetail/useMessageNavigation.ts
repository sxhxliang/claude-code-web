import { useState, useRef, useMemo } from "react";
import { SessionData, Message } from "@/types/session";

export const useMessageNavigation = (
  taskData: SessionData | null,
  isStreaming: boolean = false,
  streamedMessages: Message[] = []
) => {
  const [showNavSidebar, setShowNavSidebar] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768; // md breakpoint
    }
    return true;
  });

  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Generate navigation items
  const navigationItems = useMemo(() => {
    if (!taskData) return [];

    // Use streamed messages if streaming is active, otherwise use task data
    const messages = isStreaming && streamedMessages.length > 0
      ? streamedMessages
      : taskData.messages;

    return messages
      .filter(msg => msg.type !== 'file-history-snapshot')
      .map(msg => {
        const content = msg.message?.content;
        let label = "";
        let displayType: string = msg.type;

        if (msg.type === "user" && typeof content === "string") {
          label = content.substring(0, 15) + (content.length > 15 ? "..." : "");
        } else if (msg.type === "assistant") {
          if (typeof content === "string") {
            label = content.substring(0, 15) + (content.length > 15 ? "..." : "");
          } else if (Array.isArray(content)) {
            const toolUse = content.find(item => item.type === "tool_use");
            if (toolUse && "name" in toolUse) {
              label = toolUse.name;
              displayType = "tool";
            } else {
              const textItem = content.find(item => item.type === "text");
              if (textItem && "text" in textItem) {
                label = textItem.text.substring(0, 15) + (textItem.text.length > 15 ? "..." : "");
              }
            }
          }
        }

        return {
          uuid: msg.uuid,
          label: label,
          type: displayType,
          timestamp: msg.timestamp,
        };
      })
      .filter(item => item.label);
  }, [taskData, isStreaming, streamedMessages]);

  // Scroll to specific message
  const scrollToMessage = (uuid: string) => {
    const element = messageRefs.current.get(uuid);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.classList.add("highlight-flash");
      setTimeout(() => {
        element.classList.remove("highlight-flash");
      }, 2000);
    }
  };

  return {
    showNavSidebar,
    setShowNavSidebar,
    messageRefs,
    navigationItems,
    scrollToMessage,
  };
};
