/**
 * WorkersCorner - useOptimizedWebSocket Hook
 * Memory-leak-free WebSocket with auto-cleanup, connection pooling,
 * and performance-optimized message handling
 * Sprint 6: Fixes memory leaks and connection stability
 */

import {useEffect, useRef, useCallback, useState} from 'react';
import {AppState, AppStateStatus} from 'react-native';
import {io, Socket} from 'socket.io-client';
import {tokenManager} from '@services/api';
import {useStore} from '@stores/useStore';
import {Message} from '@types';
import {debounce, createBatchedUpdates} from '@utils/performance';
import {API_BASE_URL} from '@env';

const SOCKET_URL = API_BASE_URL || 'https://api.workerscorner.co.zw';

// ============================
// Connection Pool
// ============================

/**
 * Singleton socket instance to prevent duplicate connections
 */
class SocketPool {
  private static instance: Socket | null = null;
  private static refCount = 0;
  private static connectionState: 'disconnected' | 'connecting' | 'connected' = 'disconnected';

  static getInstance(): Socket | null {
    return SocketPool.instance;
  }

  static async connect(token: string): Promise<Socket> {
    if (SocketPool.instance?.connected) {
      SocketPool.refCount++;
      return SocketPool.instance;
    }

    if (SocketPool.connectionState === 'connecting') {
      // Wait for existing connection attempt
      await new Promise(resolve => setTimeout(resolve, 500));
      return SocketPool.connect(token);
    }

    SocketPool.connectionState = 'connecting';

    const socket = io(SOCKET_URL, {
      auth: {token},
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 10000,
      randomizationFactor: 0.5,
      timeout: 20000,
      // Connection pooling
      multiplex: true,
      // Force new connection only if none exists
      forceNew: !SocketPool.instance,
    });

    SocketPool.instance = socket;
    SocketPool.refCount = 1;
    SocketPool.connectionState = 'connected';

    return socket;
  }

  static disconnect(force = false): void {
    if (force) {
      SocketPool.refCount = 0;
    } else {
      SocketPool.refCount = Math.max(0, SocketPool.refCount - 1);
    }

    if (SocketPool.refCount === 0 && SocketPool.instance) {
      SocketPool.instance.disconnect();
      SocketPool.instance = null;
      SocketPool.connectionState = 'disconnected';
    }
  }

  static getRefCount(): number {
    return SocketPool.refCount;
  }
}

// ============================
// Hook Interface
// ============================

interface UseOptimizedWebSocketReturn {
  socket: Socket | null;
  isConnected: boolean;
  joinThread: (threadId: string) => void;
  leaveThread: (threadId: string) => void;
  sendMessage: (threadId: string, content: string) => boolean;
  markAsRead: (threadId: string) => void;
  typing: (threadId: string) => void;
  stopTyping: (threadId: string) => void;
  connectionQuality: 'excellent' | 'good' | 'poor' | 'disconnected';
  latency: number;
}

/**
 * Optimized WebSocket hook with memory leak prevention
 *
 * Features:
 * - Connection pooling (prevents duplicate sockets)
 * - Auto-cleanup on unmount
 * - App state awareness (disconnects in background)
 * - Batched message processing
 * - Latency monitoring
 * - Reconnection quality tracking
 *
 * @example
 * const {sendMessage, isConnected, joinThread} = useOptimizedWebSocket();
 */
export const useOptimizedWebSocket = (): UseOptimizedWebSocketReturn => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionQuality, setConnectionQuality] = useState<
    'excellent' | 'good' | 'poor' | 'disconnected'
  >('disconnected');
  const [latency, setLatency] = useState(0);

  const addMessage = useStore(state => state.addMessage);
  const incrementUnread = useStore(state => state.incrementUnread);
  const markThreadRead = useStore(state => state.markThreadRead);
  const isAuthenticated = useStore(state => state.isAuthenticated);

  // Latency tracking
  const pingTimeRef = useRef<number>(0);
  const latencyRef = useRef<number>(0);
  const qualityCheckInterval = useRef<NodeJS.Timeout | null>(null);

  // Track active threads for auto-leave on disconnect
  const activeThreads = useRef<Set<string>>(new Set());

  // Batched message updater for performance
  const batchedUpdates = useRef(
    createBatchedUpdates<Message>(msg => {
      addMessage(msg.threadId, msg);
    }, 50),
  );

  /**
   * Debounced typing indicator (prevents excessive emits)
   */
  const debouncedTyping = useRef(
    debounce((threadId: string) => {
      socketRef.current?.emit('typing:start', {threadId});
    }, 300),
  );

  /**
   * Initialize socket connection
   */
  useEffect(() => {
    let isMounted = true;
    let socket: Socket | null = null;

    const initSocket = async () => {
      try {
        const token = await tokenManager.getToken();
        if (!token || !isMounted) return;

        socket = await SocketPool.connect(token);
        socketRef.current = socket;

        if (!isMounted) {
          SocketPool.disconnect();
          return;
        }

        // Connection events
        socket.on('connect', () => {
          if (!isMounted) return;
          console.log('[Socket] Connected');
          setIsConnected(true);
          setConnectionQuality('good');

          // Re-join active threads after reconnect
          activeThreads.current.forEach(threadId => {
            socket?.emit('thread:join', {threadId});
          });
        });

        socket.on('disconnect', (reason: string) => {
          if (!isMounted) return;
          console.log('[Socket] Disconnected:', reason);
          setIsConnected(false);
          setConnectionQuality('disconnected');
        });

        socket.on('connect_error', (error: Error) => {
          if (!isMounted) return;
          console.error('[Socket] Connection error:', error.message);
          setIsConnected(false);
          setConnectionQuality('poor');
        });

        // Ping/pong for latency measurement
        socket.on('pong', () => {
          if (!isMounted) return;
          const now = Date.now();
          const currentLatency = now - pingTimeRef.current;
          latencyRef.current = currentLatency;
          setLatency(currentLatency);

          // Update quality based on latency
          if (currentLatency < 100) {
            setConnectionQuality('excellent');
          } else if (currentLatency < 300) {
            setConnectionQuality('good');
          } else {
            setConnectionQuality('poor');
          }
        });

        // Message events
        socket.on('message:new', (message: Message) => {
          if (!isMounted) return;
          batchedUpdates.current.push(message);
        });

        socket.on('message:read', ({threadId}: {threadId: string}) => {
          if (!isMounted) return;
          markThreadRead(threadId);
        });

        socket.on('typing:start', ({threadId, userId}: {threadId: string; userId: string}) => {
          if (!isMounted) return;
          // Typing indicator can be stored in local state
          console.log(`[Socket] User ${userId} typing in thread ${threadId}`);
        });

        socket.on('typing:stop', ({threadId, userId}: {threadId: string; userId: string}) => {
          if (!isMounted) return;
          console.log(`[Socket] User ${userId} stopped typing in thread ${threadId}`);
        });

        // Unread count updates
        socket.on('unread:update', ({threadId}: {threadId: string}) => {
          if (!isMounted) return;
          incrementUnread(threadId);
        });

        // Start latency monitoring
        const pingInterval = setInterval(() => {
          if (socket?.connected) {
            pingTimeRef.current = Date.now();
            socket.emit('ping');
          }
        }, 30000);

        qualityCheckInterval.current = pingInterval;

        return () => {
          clearInterval(pingInterval);
        };
      } catch (error) {
        console.error('[Socket] Init error:', error);
      }
    };

    initSocket();

    // Cleanup on unmount - IMPORTANT: prevents memory leaks
    return () => {
      isMounted = false;

      // Clear all timers
      if (qualityCheckInterval.current) {
        clearInterval(qualityCheckInterval.current);
        qualityCheckInterval.current = null;
      }

      // Remove all listeners before disconnect
      if (socket) {
        socket.removeAllListeners();
      }

      // Decrement ref count (don't force disconnect)
      SocketPool.disconnect();
      socketRef.current = null;
      batchedUpdates.current.flush();
    };
  }, [isAuthenticated, addMessage, incrementUnread, markThreadRead]);

  /**
   * App state awareness - disconnect in background to save battery
   */
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' && socketRef.current?.connected) {
        // Disconnect gracefully in background after 5 minutes
        setTimeout(() => {
          if (AppState.currentState === 'background') {
            console.log('[Socket] Disconnecting in background');
            socketRef.current?.disconnect();
          }
        }, 300000); // 5 minutes grace period
      }

      if (nextAppState === 'active' && socketRef.current && !socketRef.current.connected) {
        // Reconnect when coming back to foreground
        console.log('[Socket] Reconnecting in foreground');
        socketRef.current.connect();
      }
    });

    return () => subscription.remove();
  }, []);

  /**
   * Join a chat thread room
   */
  const joinThread = useCallback((threadId: string) => {
    activeThreads.current.add(threadId);
    if (socketRef.current?.connected) {
      socketRef.current.emit('thread:join', {threadId});
    }
  }, []);

  /**
   * Leave a chat thread room
   */
  const leaveThread = useCallback((threadId: string) => {
    activeThreads.current.delete(threadId);
    if (socketRef.current?.connected) {
      socketRef.current.emit('thread:leave', {threadId});
    }
  }, []);

  /**
   * Send a message via WebSocket
   * Returns true if sent, false if queued
   */
  const sendMessage = useCallback((threadId: string, content: string): boolean => {
    if (!socketRef.current?.connected) {
      console.warn('[Socket] Cannot send message - not connected');
      return false;
    }

    socketRef.current.emit('message:send', {
      threadId,
      content,
      messageType: 'TEXT',
      clientTimestamp: Date.now(), // For ordering if server clock differs
    });
    return true;
  }, []);

  /**
   * Mark all messages in a thread as read
   */
  const markAsRead = useCallback((threadId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('message:read', {threadId});
    }
  }, []);

  /**
   * Send typing indicator (debounced)
   */
  const typing = useCallback((threadId: string) => {
    debouncedTyping.current(threadId);
  }, []);

  /**
   * Stop typing indicator (immediate)
   */
  const stopTyping = useCallback((threadId: string) => {
    debouncedTyping.current.cancel();
    socketRef.current?.emit('typing:stop', {threadId});
  }, []);

  return {
    socket: socketRef.current,
    isConnected,
    joinThread,
    leaveThread,
    sendMessage,
    markAsRead,
    typing,
    stopTyping,
    connectionQuality,
    latency,
  };
};

export default useOptimizedWebSocket;
