/**
 * WorkersCorner - Push Notification Service
 * Handles push notifications for booking lifecycle events
 * Deep linking: Notification tap navigates to correct screen
 * 
 * Setup required:
 * 1. Configure Firebase Cloud Messaging (FCM) for Android
 * 2. Configure APNS for iOS
 * 3. Request notification permissions
 * 4. Handle foreground/background/quit-state notifications
 */

import {useEffect, useRef, useCallback} from 'react';
import {Platform, Alert, Linking} from 'react-native';
import messaging, {
  FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  AndroidCategory,
  EventType,
} from '@notifee/react-native';
import {useNavigation} from '@react-navigation/native';
import {useStore} from '@stores/useStore';
import bookingApi from './bookingApi';

// ============================
// Notification Types
// ============================
export type NotificationType =
  | 'BOOKING_ACCEPTED'
  | 'PAYMENT_RECEIVED'
  | 'WORKER_ON_THE_MOVE'
  | 'WORKER_ARRIVED'
  | 'JOB_COMPLETED_WORKER'
  | 'JOB_FINALIZED'
  | 'BOOKING_CANCELLED'
  | 'EXTRA_CHARGE_REQUEST'
  | 'CHAT_MESSAGE'
  | 'PAYOUT_RELEASED';

export interface BookingNotificationPayload {
  type: NotificationType;
  bookingId: string;
  title: string;
  body: string;
  timestamp: string;
  data?: Record<string, string>;
}

// ============================
// Channel IDs
// ============================
const CHANNEL_IDS = {
  BOOKING_UPDATES: 'booking-updates',
  PAYMENTS: 'payments',
  CHAT: 'chat-messages',
  GENERAL: 'general',
} as const;

// ============================
// Permission Request
// ============================
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (enabled) {
      console.log('[Notifications] Permission granted:', authStatus);
    } else {
      console.log('[Notifications] Permission denied');
    }

    return enabled;
  } catch (error) {
    console.error('[Notifications] Permission request failed:', error);
    return false;
  }
}

// ============================
// FCM Token Management
// ============================
export async function getFCMToken(): Promise<string | null> {
  try {
    const token = await messaging().getToken();
    console.log('[Notifications] FCM Token:', token);
    return token;
  } catch (error) {
    console.error('[Notifications] Failed to get FCM token:', error);
    return null;
  }
}

export async function deleteFCMToken(): Promise<void> {
  try {
    await messaging().deleteToken();
    console.log('[Notifications] FCM Token deleted');
  } catch (error) {
    console.error('[Notifications] Failed to delete FCM token:', error);
  }
}

// ============================
// Channel Creation (Android)
// ============================
export async function createNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Promise.all([
    notifee.createChannel({
      id: CHANNEL_IDS.BOOKING_UPDATES,
      name: 'Booking Updates',
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      sound: 'default',
      vibration: true,
      vibrationPattern: [300, 500],
    }),
    notifee.createChannel({
      id: CHANNEL_IDS.PAYMENTS,
      name: 'Payments',
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      sound: 'default',
    }),
    notifee.createChannel({
      id: CHANNEL_IDS.CHAT,
      name: 'Chat Messages',
      importance: AndroidImportance.DEFAULT,
      visibility: AndroidVisibility.PRIVATE,
      sound: 'default',
    }),
    notifee.createChannel({
      id: CHANNEL_IDS.GENERAL,
      name: 'General',
      importance: AndroidImportance.DEFAULT,
      sound: 'default',
    }),
  ]);
}

// ============================
// Get Channel ID for Notification Type
// ============================
function getChannelIdForType(type: NotificationType): string {
  switch (type) {
    case 'BOOKING_ACCEPTED':
    case 'WORKER_ON_THE_MOVE':
    case 'WORKER_ARRIVED':
    case 'JOB_COMPLETED_WORKER':
    case 'JOB_FINALIZED':
    case 'BOOKING_CANCELLED':
    case 'EXTRA_CHARGE_REQUEST':
      return CHANNEL_IDS.BOOKING_UPDATES;
    case 'PAYMENT_RECEIVED':
    case 'PAYOUT_RELEASED':
      return CHANNEL_IDS.PAYMENTS;
    case 'CHAT_MESSAGE':
      return CHANNEL_IDS.CHAT;
    default:
      return CHANNEL_IDS.GENERAL;
  }
}

// ============================
// Local Notification Display
// ============================
export async function displayLocalNotification(
  payload: BookingNotificationPayload,
): Promise<void> {
  const channelId = getChannelIdForType(payload.type);

  await notifee.displayNotification({
    title: payload.title,
    body: payload.body,
    data: {
      type: payload.type,
      bookingId: payload.bookingId,
      ...payload.data,
    },
    android: {
      channelId,
      importance: AndroidImportance.HIGH,
      category: AndroidCategory.CALL_TO_ACTION,
      pressAction: {
        id: 'default',
        launchActivity: 'default',
      },
      // Action buttons based on type
      actions:
        payload.type === 'BOOKING_ACCEPTED'
          ? [
              {
                title: 'Pay Now',
                pressAction: {id: 'pay_now'},
              },
              {
                title: 'View',
                pressAction: {id: 'view_booking'},
              },
            ]
          : payload.type === 'WORKER_ON_THE_MOVE'
          ? [
              {
                title: 'Track',
                pressAction: {id: 'track_worker'},
              },
            ]
          : payload.type === 'PAYMENT_RECEIVED'
          ? [
              {
                title: 'Start Job',
                pressAction: {id: 'start_job'},
              },
            ]
          : undefined,
    },
    ios: {
      categoryId: payload.type,
      sound: 'default',
    },
  });
}

// ============================
// Deep Link Handler
// ============================
const DEEP_LINK_ROUTES: Record<NotificationType, string> = {
  BOOKING_ACCEPTED: 'BookingTracking',
  PAYMENT_RECEIVED: 'BookingTracking',
  WORKER_ON_THE_MOVE: 'BookingTracking',
  WORKER_ARRIVED: 'BookingTracking',
  JOB_COMPLETED_WORKER: 'BookingTracking',
  JOB_FINALIZED: 'BookingTracking',
  BOOKING_CANCELLED: 'Bookings',
  EXTRA_CHARGE_REQUEST: 'BookingTracking',
  CHAT_MESSAGE: 'Chat',
  PAYOUT_RELEASED: 'Earnings',
};

export function getDeepLinkRoute(type: NotificationType): string {
  return DEEP_LINK_ROUTES[type] || 'Bookings';
}

export function getDeepLinkParams(
  type: NotificationType,
  bookingId: string,
): Record<string, string> {
  switch (type) {
    case 'CHAT_MESSAGE':
      return {threadId: bookingId}; // bookingId maps to threadId for chat
    default:
      return {bookingId};
  }
}

// ============================
// Use Push Notifications Hook
// ============================
export function usePushNotifications() {
  const navigation = useNavigation();
  const updateBooking = useStore(state => state.updateBooking);
  const addBooking = useStore(state => state.addBooking);

  // Handle notification tap (background/quit state)
  const handleNotificationTap = useCallback(
    async (remoteMessage: FirebaseMessagingTypes.RemoteMessage | null) => {
      if (!remoteMessage?.data) return;

      const {type, bookingId} = remoteMessage.data as {
        type: NotificationType;
        bookingId: string;
      };

      if (!type || !bookingId) return;

      const route = getDeepLinkRoute(type);
      const params = getDeepLinkParams(type, bookingId);

      // Navigate to the correct screen
      navigation.navigate(route as never, params as never);

      // Refresh booking data
      try {
        const booking = await bookingApi.getBookingDetail(bookingId);
        updateBooking(bookingId, booking);
      } catch (err) {
        console.warn('[Notifications] Failed to refresh booking:', err);
      }
    },
    [navigation, updateBooking],
  );

  // Handle foreground notification
  const handleForegroundNotification = useCallback(
    async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
      if (!remoteMessage.notification) return;

      const payload: BookingNotificationPayload = {
        type: (remoteMessage.data?.type as NotificationType) || 'GENERAL',
        bookingId: (remoteMessage.data?.bookingId as string) || '',
        title: remoteMessage.notification.title || 'WorkersCorner',
        body: remoteMessage.notification.body || '',
        timestamp: new Date().toISOString(),
        data: remoteMessage.data as Record<string, string>,
      };

      // Display local notification
      await displayLocalNotification(payload);

      // Update booking in store if we have a bookingId
      if (payload.bookingId) {
        try {
          const booking = await bookingApi.getBookingDetail(payload.bookingId);
          updateBooking(payload.bookingId, booking);
        } catch (err) {
          // Silently fail - booking may not be in our list yet
        }
      }
    },
    [updateBooking],
  );

  // Handle notifee foreground events (tap on action buttons)
  const handleNotifeeEvent = useCallback(
    async ({type, detail}: {type: EventType; detail: any}) => {
      if (
        type === EventType.ACTION_PRESS ||
        type === EventType.PRESS
      ) {
        const notificationType = detail.notification?.data
          ?.type as NotificationType;
        const bookingId = detail.notification?.data?.bookingId as string;

        if (notificationType && bookingId) {
          // Handle action buttons
          if (detail.pressAction?.id === 'pay_now') {
            navigation.navigate('BookingTracking', {
              bookingId,
              action: 'pay',
            } as never);
          } else if (detail.pressAction?.id === 'track_worker') {
            navigation.navigate('BookingTracking', {
              bookingId,
              action: 'track',
            } as never);
          } else if (detail.pressAction?.id === 'start_job') {
            navigation.navigate('BookingTracking', {bookingId} as never);
          } else {
            // Default: navigate to booking
            const route = getDeepLinkRoute(notificationType);
            const params = getDeepLinkParams(notificationType, bookingId);
            navigation.navigate(route as never, params as never);
          }
        }
      }
    },
    [navigation],
  );

  // Setup listeners
  useEffect(() => {
    // Request permissions and create channels on mount
    const setup = async () => {
      await requestNotificationPermission();
      await createNotificationChannels();
    };
    setup();

    // Check if app was opened from a notification (quit state)
    messaging()
      .getInitialNotification()
      .then(handleNotificationTap)
      .catch(console.error);

    // Handle background tap
    const unsubscribeBackground = messaging().onNotificationOpenedApp(
      handleNotificationTap,
    );

    // Handle foreground messages
    const unsubscribeForeground = messaging().onMessage(
      handleForegroundNotification,
    );

    // Handle notifee events
    const unsubscribeNotifee = notifee.onForegroundEvent(handleNotifeeEvent);

    // Token refresh
    const unsubscribeTokenRefresh = messaging().onTokenRefresh(async token => {
      console.log('[Notifications] Token refreshed:', token);
      // Send new token to backend
      // await api.post('/users/fcm-token', { token });
    });

    return () => {
      unsubscribeBackground();
      unsubscribeForeground();
      unsubscribeNotifee();
      unsubscribeTokenRefresh();
    };
  }, [
    handleNotificationTap,
    handleForegroundNotification,
    handleNotifeeEvent,
  ]);

  return {
    requestPermission: requestNotificationPermission,
    getToken: getFCMToken,
    deleteToken: deleteFCMToken,
  };
}

// ============================
// Notification Triggers (for testing/local scheduling)
// ============================
export async function scheduleBookingReminder(
  bookingId: string,
  scheduledTime: Date,
  title: string,
  body: string,
): Promise<string | null> {
  try {
    const trigger = {
      type: 'timestamp' as const,
      timestamp: scheduledTime.getTime(),
    };

    const notificationId = await notifee.createTriggerNotification(
      {
        title,
        body,
        data: {bookingId, type: 'BOOKING_REMINDER'},
        android: {
          channelId: CHANNEL_IDS.BOOKING_UPDATES,
          importance: AndroidImportance.HIGH,
        },
      },
      trigger,
    );

    return notificationId;
  } catch (error) {
    console.error('[Notifications] Failed to schedule reminder:', error);
    return null;
  }
}

// ============================
// Cancel notifications
// ============================
export async function cancelNotification(notificationId: string): Promise<void> {
  try {
    await notifee.cancelNotification(notificationId);
  } catch (error) {
    console.error('[Notifications] Failed to cancel notification:', error);
  }
}

export async function cancelAllNotifications(): Promise<void> {
  try {
    await notifee.cancelAllNotifications();
  } catch (error) {
    console.error('[Notifications] Failed to cancel all notifications:', error);
  }
}

export default {
  requestNotificationPermission,
  getFCMToken,
  deleteFCMToken,
  createNotificationChannels,
  displayLocalNotification,
  getDeepLinkRoute,
  getDeepLinkParams,
  scheduleBookingReminder,
  cancelNotification,
  cancelAllNotifications,
  usePushNotifications,
};
