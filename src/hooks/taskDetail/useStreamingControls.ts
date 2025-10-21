import { useState, useEffect, useRef } from "react";
import { Message } from "@/types/session";
import { StreamingService } from "@/services/streaming";

export const useStreamingControls = (backendSessionId?: string) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedMessages, setStreamedMessages] = useState<Message[]>([]);
  const streamingServiceRef = useRef<StreamingService | null>(null);

  // Initialize streaming service
  useEffect(() => {
    streamingServiceRef.current = new StreamingService();
    return () => {
      streamingServiceRef.current?.stop();
    };
  }, []);

  const handleStartStreaming = (
    onComplete?: () => void,
    onError?: (error: Error) => void,
    interval: number = 800
  ) => {
    if (!streamingServiceRef.current) return;

    setStreamedMessages([]);
    setIsStreaming(true);

    // Use session streaming if backendSessionId is provided, otherwise use mock
    const config = backendSessionId
      ? { mode: "session" as const, sessionId: backendSessionId, fromLine: 0 }
      : { mode: "mock" as const, interval };

    void streamingServiceRef.current.start(config, {
      onMessage: (message: Message) => {
        setStreamedMessages((prev) => [...prev, message]);
      },
      onComplete: () => {
        setIsStreaming(false);
        onComplete?.();
      },
      onError: (error: Error) => {
        setIsStreaming(false);
        onError?.(error);
      },
    });
  };

  const handleStopStreaming = (onStop?: () => void) => {
    streamingServiceRef.current?.stop();
    setIsStreaming(false);
    onStop?.();
  };

  const handleResetStreaming = () => {
    streamingServiceRef.current?.reset();
    setStreamedMessages([]);
    setIsStreaming(false);
  };

  const getTotalMessages = () => {
    return streamedMessages.length;
  };

  return {
    isStreaming,
    streamedMessages,
    handleStartStreaming,
    handleStopStreaming,
    handleResetStreaming,
    getTotalMessages,
  };
};
