import { useState, useEffect } from "react";
import { SessionData, Message } from "@/types/session";
import { fetchSessionData } from "@/services/sessions";
import { shouldFilterMessage } from "@/utils/taskDetail";

export const useSessionData = (id?: string) => {
  const [taskData, setTaskData] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSessionData = async () => {
      if (!id) {
        setError("Session ID is missing");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await fetchSessionData(id);

        const filteredData = {
          ...data,
          messages: data.messages.filter(msg => !shouldFilterMessage(msg))
        };

        setTaskData(filteredData);
        setError(null);
      } catch (err) {
        console.error("Failed to load session data:", err);
        setError("使用本地数据（网络请求失败）");
      } finally {
        setLoading(false);
      }
    };

    loadSessionData();
  }, [id]);

  return { taskData, loading, error };
};
