import { useState, useCallback } from "react";
import { Message } from "@/types/session";
import { CreateSessionRequest } from "@/services/realTimeStreaming";
import { useStreaming } from "@/contexts/StreamingContext";

/**
 * Hook for managing streaming controls using the global StreamingContext
 * Provides compatibility with legacy code while using the new context-based approach
 */
export const useStreamingControls = (sessionId?: string) => {
  const streaming = useStreaming();
  const [createdSessionId, setCreatedSessionId] = useState<string | null>(null);

  const handleCreateAndStream = useCallback((
    request: CreateSessionRequest,
    onTempIdCreated?: (tempId: string) => void,
    onComplete?: () => void,
    onError?: (error: Error) => void
  ) => {
    setCreatedSessionId(null);

    streaming.startCreateAndStream(
      request,
      onTempIdCreated,
      (realSessionId: string) => {
        setCreatedSessionId(realSessionId);
        onComplete?.();
      },
      onError
    );
  }, [streaming]);

  const handleStartStreaming = useCallback((
    onComplete?: () => void,
    onError?: (error: Error) => void,
    fromLine: number = 0
  ) => {
    if (!sessionId) {
      console.warn("handleStartStreaming called without sessionId");
      return;
    }

    streaming.startConnectStream(
      sessionId,
      onComplete,
      onError,
      fromLine
    );
  }, [streaming, sessionId]);

  const handleStopStreaming = useCallback((onStop?: () => void) => {
    if (sessionId) {
      streaming.stopStreaming(sessionId);
    }
    onStop?.();
  }, [streaming, sessionId]);

  const handleResetStreaming = useCallback(() => {
    if (sessionId) {
      streaming.clearSession(sessionId);
    }
    setCreatedSessionId(null);
  }, [streaming, sessionId]);

  // Computed values from context
  const isStreaming = sessionId ? streaming.isSessionStreaming(sessionId) : false;
  const streamedMessages = sessionId ? streaming.getStreamingMessages(sessionId) : [];
  const getTotalMessages = () => {
    return sessionId ? streaming.getStreamingMessageCount(sessionId) : 0;
  };

  return {
    isStreaming,
    streamedMessages,
    createdSessionId,
    handleStartStreaming,
    handleStopStreaming,
    handleResetStreaming,
    handleCreateAndStream,
    getTotalMessages,
  };
};
