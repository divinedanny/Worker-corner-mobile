/**
 * WorkersCorner - useWebSocket Hook
 * Socket.io connection for real-time chat messaging
 */

import {useEffect, useRef, useCallback, useState} from 'react';
import {io, Socket} from 'socket.io-client';
import {tokenManager} from '@services/api';
import {useStore} from '@stores/useStore';
import {Message} from '@types';
import {API_BASE_URL} from '@env';

interface UseWebSocketReturn {
  socket: Socket | null;
  isConnected: boolean;
  joinThread: (threadId: string) => void;
  leaveThread: (threadId: string) => void;
  sendMessage: (threadId: string, content: string) => void;
  markAsRead: (threadId: string) => void;
  typing: (threadId: string) => void;
  stopTyping: (threadId: string) => void;
}

const SOCKET_URL = API_BASE_URL || 'https://api.workerscorner.co.zw';

export const useWebSocket = (): UseWebSocketReturn => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const addMessage = useStore(state => state.addMessage);
  const incrementUnread = useStore(state => state.incrementUnread);
  const markThreadRead = useStore(state => state.markThreadRead);

  /**
   * Initialize socket connection
   */
  useEffect(() => {
    let socket: Socket;

    const initSocket = async () => {
      try {
        const token = await tokenManager.getToken();
        if (!token) return;

        socket = io(SOCKET_URL, {
          auth: {token},
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionAttempts: 10,
          reconnectionDelay: 2000,
          timeout: 20000,
        });

        socket.on('connect', () => {
          console.log('[Socket] Connected');
          setIsConnected(true);
        });

        socket.on('disconnect', (reason) => {
          console.log('[Socket] Disconnected:', reason);
          setIsConnected(false);
        });

        socket.on('connect_error', (error) => {
          console.error('[Socket] Connection error:', error.message);
          setIsConnected(false);
        });

        // Listen for new messages
        socket.on('message:new', (message: Message) => {
          addMessage(message.threadId, message);
        });

        // Listen for messages read
        socket.on('message:read', ({threadId}: {threadId: string}) => {
          markThreadRead(threadId);
        });

        // Listen for typing indicators
        socket.on('typing:start', ({threadId, userId}: {threadId: string; userId: string}) => {
          // Typing indicator can be stored in local state or context
          console.log(`[Socket] User ${userId} typing in thread ${threadId}`);
        });

        socket.on('typing:stop', ({threadId, userId}: {threadId: string; userId: string}) => {
          console.log(`[Socket] User ${userId} stopped typing in thread ${threadId}`);
        });

        // Listen for unread count updates
        socket.on('unread:update', ({threadId}: {threadId: string}) => {
          incrementUnread(threadId);
        });

        socketRef.current = socket;
      } catch (error) {
        console.error('[Socket] Init error:', error);
      }
    };

    initSocket();

    return () => {
      if (socket) {
        socket.disconnect();
      }
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [addMessage, incrementUnread, markThreadRead]);

  /**
   * Join a chat thread room
   */
  const joinThread = useCallback((threadId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('thread:join', {threadId});
    }
  }, []);

  /**
   * Leave a chat thread room
   */
  const leaveThread = useCallback((threadId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('thread:leave', {threadId});
    }
  }, []);

  /**
   * Send a message via WebSocket
   */
  const sendMessage = useCallback((threadId: string, content: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('message:send', {
        threadId,
        content,
        messageType: 'TEXT',
      });
    }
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
   * Send typing indicator
   */
  const typing = useCallback((threadId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('typing:start', {threadId});
    }
  }, []);

  /**
   * Stop typing indicator
   */
  const stopTyping = useCallback((threadId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('typing:stop', {threadId});
    }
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
  };
};

export default useWebSocket;
