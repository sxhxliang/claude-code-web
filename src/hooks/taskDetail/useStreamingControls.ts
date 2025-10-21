import { useState, useEffect, useRef } from "react";
import { Message } from "@/types/session";
import { StreamingSessionService } from "@/services/streamingSession";
import { RealTimeStreamingService } from "@/services/realTimeStreaming";

export const useStreamingControls = (backendSessionId?: string) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedMessages, setStreamedMessages] = useState<Message[]>([]);
  const streamingServiceRef = useRef<StreamingSessionService | null>(null);
  const realTimeServiceRef = useRef<RealTimeStreamingService | null>(null);

  // Initialize streaming services
  useEffect(() => {
    streamingServiceRef.current = new StreamingSessionService();
    realTimeServiceRef.current = new RealTimeStreamingService();
    return () => {
      streamingServiceRef.current?.stop();
      realTimeServiceRef.current?.stop();
    };
  }, []);

  const handleStartStreaming = (
    onComplete?: () => void,
    onError?: (error: Error) => void,
    interval: number = 800
  ) => {
    setStreamedMessages([]);
    setIsStreaming(true);

    // Use real-time service if backendSessionId is provided
    if (backendSessionId && realTimeServiceRef.current) {
      realTimeServiceRef.current.start(
        backendSessionId,
        (message: Message) => {
          setStreamedMessages((prev) => [...prev, message]);
        },
        () => {
          setIsStreaming(false);
          onComplete?.();
        },
        (error: Error) => {
          setIsStreaming(false);
          onError?.(error);
        },
        0 // Start from beginning
      );
    } else if (streamingServiceRef.current) {
      // Fall back to mock service
      streamingServiceRef.current.start(
        (message: Message) => {
          setStreamedMessages((prev) => [...prev, message]);
        },
        () => {
          setIsStreaming(false);
          onComplete?.();
        },
        (error: Error) => {
          setIsStreaming(false);
          onError?.(error);
        },
        interval
      );
    }
  };

  const handleStopStreaming = (onStop?: () => void) => {
    streamingServiceRef.current?.stop();
    realTimeServiceRef.current?.stop();
    setIsStreaming(false);
    onStop?.();
  };

  const handleResetStreaming = () => {
    streamingServiceRef.current?.reset();
    realTimeServiceRef.current?.reset();
    setStreamedMessages([]);
    setIsStreaming(false);
  };

  const getTotalMessages = () => {
    return streamingServiceRef.current?.getTotalMessages() || streamedMessages.length;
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
