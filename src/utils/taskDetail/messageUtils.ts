import { Message } from "@/types/session";

/**
 * 过滤掉不需要显示的消息
 */
export const shouldFilterMessage = (message: Message): boolean => {
  // Filter messages with isMeta === true
  if (message.isMeta === true) {
    return true;
  }

  // Check if message content contains command tags
  const content = message.message?.content;
  if (typeof content === 'string') {
    if (content.includes('<command-name>') ||
        content.includes('</command-name>') ||
        content.includes('<local-command-stdout>') ||
        content.includes('</local-command-stdout>')) {
      return true;
    }
  } else if (Array.isArray(content)) {
    // Check text items in array content
    for (const item of content) {
      if ("text" in item && typeof item.text === 'string') {
        if (item.text.includes('<command-name>') ||
            item.text.includes('</command-name>') ||
            item.text.includes('<local-command-stdout>') ||
            item.text.includes('</local-command-stdout>')) {
          return true;
        }
      }
    }
  }

  return false;
};

/**
 * 导出会话数据为 Markdown 格式
 */
export const exportSessionToMarkdown = (messages: Message[], sessionId?: string): string => {
  let markdown = "# Task Detail\n\n";

  const summaryMessage = messages.find(m => m.type === 'summary');
  if (summaryMessage?.summary) {
    markdown += `**Summary:** ${summaryMessage.summary}\n\n`;
  }

  const firstUserMessage = messages.find(m => m.type === 'user' && m.message?.content);
  if (firstUserMessage && typeof firstUserMessage.message?.content === 'string') {
    markdown += `**Task:** ${firstUserMessage.message.content}\n\n`;
  }

  markdown += "---\n\n";

  messages
    .filter(msg => msg.type !== 'file-history-snapshot' && msg.type !== 'summary')
    .forEach(msg => {
      const content = msg.message?.content;

      if (msg.type === "user") {
        markdown += "## 👤 User\n\n";
        if (typeof content === "string") {
          markdown += content + "\n\n";
        }
      } else if (msg.type === "assistant") {
        markdown += "## 🤖 Assistant\n\n";
        if (typeof content === "string") {
          markdown += content + "\n\n";
        } else if (Array.isArray(content)) {
          content.forEach(item => {
            if ("text" in item && item.text) {
              markdown += item.text + "\n\n";
            } else if ("name" in item && item.type === "tool_use") {
              markdown += `**Tool:** ${item.name}\n\n`;
              markdown += "```json\n" + JSON.stringify(item.input, null, 2) + "\n```\n\n";
            }
          });
        }
      }
    });

  return markdown;
};

/**
 * 下载 Markdown 文件
 */
export const downloadMarkdownFile = (content: string, filename: string): void => {
  const blob = new Blob([content], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/**
 * 复制文本到剪贴板
 */
export const copyToClipboard = async (text: string): Promise<void> => {
  await navigator.clipboard.writeText(text);
};

/**
 * 生成导航项
 */
export const generateNavigationItems = (messages: Message[]) => {
  return messages
    .filter(msg => msg.type !== 'file-history-snapshot')
    .map(msg => {
      const content = msg.message?.content;
      let label = "";
      let type = msg.type;

      if (msg.type === "user" && typeof content === "string") {
        label = content.substring(0, 50) + (content.length > 50 ? "..." : "");
      } else if (msg.type === "assistant") {
        if (typeof content === "string") {
          label = content.substring(0, 50) + (content.length > 50 ? "..." : "");
        } else if (Array.isArray(content)) {
          const toolUse = content.find(item => item.type === "tool_use");
          if (toolUse && "name" in toolUse) {
            label = toolUse.name;
            type = "tool";
          } else {
            const textItem = content.find(item => item.type === "text");
            if (textItem && "text" in textItem) {
              label = textItem.text.substring(0, 50) + (textItem.text.length > 50 ? "..." : "");
            }
          }
        }
      }

      return {
        uuid: msg.uuid,
        label: label,
        type,
        timestamp: msg.timestamp,
      };
    })
    .filter(item => item.label);
};
