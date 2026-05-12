/**
 * WorkersCorner - Chat API Service (Enhanced for Sprint 5)
 * REST endpoints for chat threads and messages
 * WebSocket connection management for real-time messaging
 */

import api from './api';
import {
  ChatThread,
  Message,
  SendMessageInput,
  ApiResponse,
  PaginatedResponse,
} from '@types';

const chatApi = {
  /**
   * Get all chat threads for the authenticated user
   */
  async getThreads(): Promise<ChatThread[]> {
    const response = await api.get<ApiResponse<ChatThread[]>>('/chat/threads');
    return response.data.data;
  },

  /**
   * Get a single thread by ID
   */
  async getThread(threadId: string): Promise<ChatThread> {
    const response = await api.get<ApiResponse<ChatThread>>(
      `/chat/threads/${threadId}`,
    );
    return response.data.data;
  },

  /**
   * Create a new chat thread for a booking
   */
  async createThread(bookingId: string): Promise<ChatThread> {
    const response = await api.post<ApiResponse<ChatThread>>('/chat/threads', {
      bookingId,
    });
    return response.data.data;
  },

  /**
   * Get messages for a thread (paginated)
   */
  async getMessages(
    threadId: string,
    page = 1,
    limit = 50,
  ): Promise<PaginatedResponse<Message>> {
    const response = await api.get<ApiResponse<PaginatedResponse<Message>>>(
      `/chat/threads/${threadId}/messages`,
      {
        params: {page, limit},
      },
    );
    return response.data.data;
  },

  /**
   * Send a message via REST (fallback if WebSocket unavailable)
   */
  async sendMessage(data: SendMessageInput): Promise<Message> {
    const response = await api.post<ApiResponse<Message>>(
      `/chat/threads/${data.threadId}/messages`,
      {
        content: data.content,
        messageType: data.messageType || 'TEXT',
        fileUrl: data.fileUrl,
      },
    );
    return response.data.data;
  },

  /**
   * Mark all messages in a thread as read
   */
  async markAsRead(threadId: string): Promise<void> {
    await api.post(`/chat/threads/${threadId}/read`);
  },

  /**
   * Mark a specific message as read
   */
  async markMessageRead(messageId: string): Promise<void> {
    await api.put(`/chat/messages/${messageId}/read`);
  },

  /**
   * Get unread message count across all threads
   */
  async getUnreadCount(): Promise<number> {
    const response = await api.get<ApiResponse<{count: number}>>(
      '/chat/unread-count',
    );
    return response.data.data.count;
  },

  /**
   * Search threads by participant name
   */
  async searchThreads(query: string): Promise<ChatThread[]> {
    const response = await api.get<ApiResponse<ChatThread[]>>(
      '/chat/threads/search',
      {
        params: {q: query},
      },
    );
    return response.data.data;
  },

  /**
   * Delete a thread (archive/hide for current user)
   */
  async deleteThread(threadId: string): Promise<void> {
    await api.delete(`/chat/threads/${threadId}`);
  },

  /**
   * Upload a file for chat
   */
  async uploadFile(
    threadId: string,
    file: {
      uri: string;
      name: string;
      type: string;
    },
  ): Promise<{url: string}> {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);

    const response = await api.post<ApiResponse<{url: string}>>(
      `/chat/threads/${threadId}/upload`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return response.data.data;
  },
};

export default chatApi;
