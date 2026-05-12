/**
 * WorkersCorner - Notification API Service
 * FCM token registration and management with backend
 */

import api from './api';
import {ApiResponse} from '@types';

export interface FcmTokenInput {
  token: string;
  platform: 'ios' | 'android';
  deviceId?: string;
}

const notificationApi = {
  /**
   * Register FCM token with backend
   * Called after obtaining FCM token from Firebase
   */
  async registerFcmToken(token: string): Promise<void> {
    const platform =
      typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent)
        ? 'ios'
        : 'android';

    const body: FcmTokenInput = {
      token,
      platform,
    };

    await api.post<ApiResponse<void>>('/users/fcm-token', body);
  },

  /**
   * Unregister FCM token (on logout or token refresh)
   */
  async unregisterFcmToken(): Promise<void> {
    await api.delete<ApiResponse<void>>('/users/fcm-token');
  },

  /**
   * Get notification preferences
   */
  async getNotificationPreferences(): Promise<{
    bookingUpdates: boolean;
    chatMessages: boolean;
    payments: boolean;
    promotions: boolean;
  }> {
    const response = await api.get<
      ApiResponse<{
        bookingUpdates: boolean;
        chatMessages: boolean;
        payments: boolean;
        promotions: boolean;
      }>
    >('/users/notification-preferences');
    return response.data.data;
  },

  /**
   * Update notification preferences
   */
  async updateNotificationPreferences(
    preferences: Partial<{
      bookingUpdates: boolean;
      chatMessages: boolean;
      payments: boolean;
      promotions: boolean;
    }>,
  ): Promise<void> {
    await api.put<ApiResponse<void>>(
      '/users/notification-preferences',
      preferences,
    );
  },
};

export default notificationApi;
