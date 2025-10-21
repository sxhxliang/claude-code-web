import { useState, useMemo } from "react";
import { Message, SessionData, ToolResultContent } from "@/types/session";

export type MessageTypeFilter = "all" | "user" | "assistant" | "tools";

export const useMessageFilter = (
  taskData: SessionData | null,
  isStreaming: boolean,
  streamedMessages: Message[]
) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [messageTypeFilter, setMessageTypeFilter] = useState<MessageTypeFilter>("all");

  // Build a map of tool_use_id to tool_result across all messages
  const toolResultsMap = useMemo(() => {
    const map = new Map<string, ToolResultContent>();

    const sourceMessages = isStreaming && streamedMessages.length > 0
      ? streamedMessages
      : (taskData?.messages || []);

    sourceMessages.forEach(message => {
      if (message.type === "file-history-snapshot") return;

      const content = message.message?.content;
      if (Array.isArray(content)) {
        content.forEach(item => {
          if ("tool_use_id" in item && item.type === "tool_result") {
            map.set(item.tool_use_id, item);
          }
        });
      }
    });

    return map;
  }, [taskData, isStreaming, streamedMessages]);

  // Filter messages based on search query and type filter
  const filteredMessages = useMemo(() => {
    const sourceMessages = isStreaming && streamedMessages.length > 0
      ? streamedMessages
      : (taskData?.messages || []);

    let messages = sourceMessages.filter(msg => msg.type !== 'file-history-snapshot');

    // Apply type filter
    if (messageTypeFilter !== "all") {
      messages = messages.filter(msg => {
        if (messageTypeFilter === "tools") {
          const content = msg.message?.content;
          return Array.isArray(content) && content.some(item =>
            item.type === "tool_use" || item.type === "tool_result"
          );
        }
        return msg.type === messageTypeFilter;
      });
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      messages = messages.filter(msg => {
        const content = msg.message?.content;
        if (typeof content === "string") {
          return content.toLowerCase().includes(query);
        }
        if (Array.isArray(content)) {
          return content.some(item => {
            if ("text" in item && item.text) {
              return item.text.toLowerCase().includes(query);
            }
            if ("name" in item && item.name) {
              return item.name.toLowerCase().includes(query);
            }
            return false;
          });
        }
        return false;
      });
    }

    return messages;
  }, [taskData, searchQuery, messageTypeFilter, isStreaming, streamedMessages]);

  return {
    searchQuery,
    setSearchQuery,
    messageTypeFilter,
    setMessageTypeFilter,
    filteredMessages,
    toolResultsMap,
  };
};
