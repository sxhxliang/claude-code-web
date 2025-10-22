import React, { createContext, useContext, useRef, useState, useCallback, ReactNode } from "react";
import { Message } from "@/types/session";
import { RealTimeStreamingService, CreateSessionRequest } from "@/services/realTimeStreaming";

interface StreamingState {
  isStreaming: boolean;
  messages: Message[];
  messageCount: number;
  error: Error | null;
}

interface StreamingContextValue {
  // Get streaming state for a specific session
  getStreamingState: (sessionId: string) => StreamingState | undefined;

  // Check if a session is currently streaming
  isSessionStreaming: (sessionId: string) => boolean;

  // Get streaming messages for a session
  getStreamingMessages: (sessionId: string) => Message[];

  // Get message count for a streaming session
  getStreamingMessageCount: (sessionId: string) => number;

  // Get all session IDs that are currently streaming
  getStreamingSessionIds: () => string[];

  // Start streaming for a new session (POST /sessions)
  startCreateAndStream: (
    request: CreateSessionRequest,
    onTempIdCreated?: (tempId: string) => void,
    onComplete?: (sessionId: string) => void,
    onError?: (error: Error) => void
  ) => void;

  // Start streaming for an existing session (GET /sessions/{id})
  startConnectStream: (
    sessionId: string,
    onComplete?: () => void,
    onError?: (error: Error) => void,
    fromLine?: number
  ) => void;

  // Stop streaming for a specific session
  stopStreaming: (sessionId: string) => void;

  // Clear streaming data for a session
  clearSession: (sessionId: string) => void;
}

const StreamingContext = createContext<StreamingContextValue | undefined>(undefined);

export const useStreaming = () => {
  const context = useContext(StreamingContext);
  if (!context) {
    throw new Error("useStreaming must be used within StreamingProvider");
  }
  return context;
};

interface StreamingProviderProps {
  children: ReactNode;
}

export const StreamingProvider: React.FC<StreamingProviderProps> = ({ children }) => {
  // Map of sessionId -> StreamingState
  const [streamingStates, setStreamingStates] = useState<Map<string, StreamingState>>(new Map());

  // Map of sessionId -> RealTimeStreamingService
  const servicesRef = useRef<Map<string, RealTimeStreamingService>>(new Map());

  const getStreamingState = useCallback((sessionId: string): StreamingState | undefined => {
    return streamingStates.get(sessionId);
  }, [streamingStates]);

  const isSessionStreaming = useCallback((sessionId: string): boolean => {
    const state = streamingStates.get(sessionId);
    return state?.isStreaming || false;
  }, [streamingStates]);

  const getStreamingMessages = useCallback((sessionId: string): Message[] => {
    const state = streamingStates.get(sessionId);
    return state?.messages || [];
  }, [streamingStates]);

  const getStreamingMessageCount = useCallback((sessionId: string): number => {
    const state = streamingStates.get(sessionId);
    return state?.messageCount || 0;
  }, [streamingStates]);

  const getStreamingSessionIds = useCallback((): string[] => {
    return Array.from(streamingStates.entries())
      .filter(([_, state]) => state.isStreaming)
      .map(([sessionId]) => sessionId);
  }, [streamingStates]);

  const updateStreamingState = useCallback((sessionId: string, updates: Partial<StreamingState>) => {
    setStreamingStates((prev) => {
      const newMap = new Map(prev);
      const currentState = newMap.get(sessionId) || {
        isStreaming: false,
        messages: [],
        messageCount: 0,
        error: null,
      };
      newMap.set(sessionId, { ...currentState, ...updates });
      return newMap;
    });
  }, []);

  const startCreateAndStream = useCallback((
    request: CreateSessionRequest,
    onTempIdCreated?: (tempId: string) => void,
    onComplete?: (sessionId: string) => void,
    onError?: (error: Error) => void
  ) => {
    // Create a temporary ID for the streaming session (will be replaced with real ID)
    const tempId = `temp-${Date.now()}`;

    // Immediately notify caller of tempId
    onTempIdCreated?.(tempId);

    const service = new RealTimeStreamingService();
    servicesRef.current.set(tempId, service);

    // Initialize streaming state
    updateStreamingState(tempId, {
      isStreaming: true,
      messages: [],
      messageCount: 0,
      error: null,
    });

    service.createAndStream(
      request,
      (message: Message) => {
        // Add message to streaming state
        setStreamingStates((prev) => {
          const newMap = new Map(prev);
          const currentState = newMap.get(tempId);
          if (currentState) {
            const newMessages = [...currentState.messages, message];
            newMap.set(tempId, {
              ...currentState,
              messages: newMessages,
              messageCount: newMessages.length,
            });
          }
          return newMap;
        });
      },
      () => {
        // Get the real session ID from the service
        const realSessionId = service.getSessionId();

        if (realSessionId) {
          // Move streaming state from temp ID to real ID
          setStreamingStates((prev) => {
            const newMap = new Map(prev);
            const tempState = newMap.get(tempId);
            if (tempState) {
              newMap.set(realSessionId, {
                ...tempState,
                isStreaming: false,
              });
              newMap.delete(tempId);
            }
            return newMap;
          });

          // Move service reference
          servicesRef.current.set(realSessionId, service);
          servicesRef.current.delete(tempId);

          onComplete?.(realSessionId);
        } else {
          // No session ID received, just mark as complete
          updateStreamingState(tempId, { isStreaming: false });
        }
      },
      (error: Error) => {
        updateStreamingState(tempId, {
          isStreaming: false,
          error,
        });
        onError?.(error);
      }
    );
  }, [updateStreamingState]);

  const startConnectStream = useCallback((
    sessionId: string,
    onComplete?: () => void,
    onError?: (error: Error) => void,
    fromLine: number = 0
  ) => {
    const service = new RealTimeStreamingService();
    servicesRef.current.set(sessionId, service);

    // Initialize streaming state
    updateStreamingState(sessionId, {
      isStreaming: true,
      messages: [],
      messageCount: 0,
      error: null,
    });

    service.start(
      sessionId,
      (message: Message) => {
        // Add message to streaming state
        setStreamingStates((prev) => {
          const newMap = new Map(prev);
          const currentState = newMap.get(sessionId);
          if (currentState) {
            const newMessages = [...currentState.messages, message];
            newMap.set(sessionId, {
              ...currentState,
              messages: newMessages,
              messageCount: newMessages.length,
            });
          }
          return newMap;
        });
      },
      () => {
        updateStreamingState(sessionId, { isStreaming: false });
        onComplete?.();
      },
      (error: Error) => {
        updateStreamingState(sessionId, {
          isStreaming: false,
          error,
        });
        onError?.(error);
      },
      fromLine
    );
  }, [updateStreamingState]);

  const stopStreaming = useCallback((sessionId: string) => {
    const service = servicesRef.current.get(sessionId);
    if (service) {
      service.stop();
      updateStreamingState(sessionId, { isStreaming: false });
    }
  }, [updateStreamingState]);

  const clearSession = useCallback((sessionId: string) => {
    const service = servicesRef.current.get(sessionId);
    if (service) {
      service.stop();
      servicesRef.current.delete(sessionId);
    }
    setStreamingStates((prev) => {
      const newMap = new Map(prev);
      newMap.delete(sessionId);
      return newMap;
    });
  }, []);

  const value: StreamingContextValue = {
    getStreamingState,
    isSessionStreaming,
    getStreamingMessages,
    getStreamingMessageCount,
    getStreamingSessionIds,
    startCreateAndStream,
    startConnectStream,
    stopStreaming,
    clearSession,
  };

  return (
    <StreamingContext.Provider value={value}>
      {children}
    </StreamingContext.Provider>
  );
};
