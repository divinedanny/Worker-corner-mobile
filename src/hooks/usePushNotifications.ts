/**
 * WorkersCorner - usePushNotifications Hook
 * Initializes FCM on app launch, handles permission requests,
 * token registration, foreground/background/killed-state notifications,
 * and deep-link navigation from notification taps
 */

import {useEffect, useRef, useCallback} from 'react';
import {Platform, Alert, AppState} from 'react-native';
import messaging, {
  FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import notifee, {EventType} from '@notifee/react-native';
import {useNavigation} from '@react-navigation/native';
import {useStore} from '@stores/useStore';
import notificationApi from '@services/notificationApi';
import bookingApi from '@services/bookingApi';
import chatApi from '@services/chatApi';
import {
  requestNotificationPermission,
  createNotificationChannels,
  displayLocalNotification,
  getDeepLinkRoute,
  getDeepLinkParams,
  NotificationType,
} from '@services/notificationService';

// ============================
// Notification Handlers
// ============================
const notificationHandlers: Record<
  string,
  (data: Record<string, string>, navigation: any) => void
> = {
  BOOKING_ACCEPTED: (data, navigation) =>
    navigation.navigate('BookingTracking', {bookingId: data.bookingId}),
  PAYMENT_RECEIVED: (data, navigation) =>
    navigation.navigate('BookingTracking', {bookingId: data.bookingId}),
  WORKER_ON_THE_MOVE: (data, navigation) =>
    navigation.navigate('BookingTracking', {bookingId: data.bookingId}),
  WORKER_ARRIVED: (data, navigation) =>
    navigation.navigate('BookingTracking', {bookingId: data.bookingId}),
  JOB_COMPLETED_WORKER: (data, navigation) =>
    navigation.navigate('BookingTracking', {bookingId: data.bookingId}),
  JOB_FINALIZED: (data, navigation) =>
    navigation.navigate('BookingTracking', {bookingId: data.bookingId}),
  BOOKING_CANCELLED: (data, navigation) =>
    navigation.navigate('Bookings', undefined),
  PAYOUT_RELEASED: (data, navigation) =>
    navigation.navigate('TalentBookings', undefined),
  CHAT_MESSAGE: (data, navigation) => {
    // For chat messages, navigate to the chat screen
    navigation.navigate('Chat', {threadId: data.threadId});
  },
  VETTING_DECISION: (data, navigation) =>
    navigation.navigate('Profile', undefined),
  MEETING_REMINDER: (data, navigation) =>
    navigation.navigate('Meetings', undefined),
};

// ============================
// Hook
// ============================
export const usePushNotifications = () => {
  const navigation = useNavigation();
  const updateBooking = useStore(state => state.updateBooking);
  const addBooking = useStore(state => state.addBooking);
  const incrementUnread = useStore(state => state.incrementUnread);
  const appStateRef = useRef(AppState.currentState);

  /**
   * Handle notification tap (background or quit state)
   */
  const handleNotificationTap = useCallback(
    async (remoteMessage: FirebaseMessagingTypes.RemoteMessage | null) => {
      if (!remoteMessage?.data) return;

      const {type, ...data} = remoteMessage.data;
      const notificationType = (type as NotificationType) || 'GENERAL';

      console.log('[PushNotifications] Tap:', notificationType, data);

      // Execute deep link handler
      const handler = notificationHandlers[notificationType];
      if (handler) {
        try {
          handler(data as Record<string, string>, navigation);
        } catch (err) {
          console.warn('[PushNotifications] Navigation failed:', err);
        }
      } else {
        // Default fallback
        const route = getDeepLinkRoute(notificationType);
        const params = getDeepLinkParams(
          notificationType,
          (data as Record<string, string>).bookingId || '',
        );
        navigation.navigate(route as never, params as never);
      }

      // Refresh booking data in background
      const bookingId = (data as Record<string, string>).bookingId;
      if (bookingId) {
        try {
          const booking = await bookingApi.getBookingDetail(bookingId);
          updateBooking(bookingId, booking);
        } catch {
          // Silently fail
        }
      }
    },
    [navigation, updateBooking],
  );

  /**
   * Handle foreground message (app in foreground)
   */
  const handleForegroundMessage = useCallback(
    async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
      if (!remoteMessage.notification) return;

      const {type, ...data} = remoteMessage.data || {};
      const notificationType = (type as NotificationType) || 'GENERAL';

      console.log('[PushNotifications] Foreground:', notificationType);

      // Display local notification (in-app toast style)
      await displayLocalNotification({
        type: notificationType,
        bookingId: (data as Record<string, string>)?.bookingId || '',
        title: remoteMessage.notification.title || 'WorkersCorner',
        body: remoteMessage.notification.body || '',
        timestamp: new Date().toISOString(),
        data: data as Record<string, string>,
      });

      // Handle CHAT_MESSAGE specially - increment unread
      if (notificationType === 'CHAT_MESSAGE') {
        const threadId = (data as Record<string, string>)?.threadId;
        if (threadId) {
          incrementUnread(threadId);
        }
      }

      // Refresh booking data
      const bookingId = (data as Record<string, string>)?.bookingId;
      if (bookingId) {
        try {
          const booking = await bookingApi.getBookingDetail(bookingId);
          updateBooking(bookingId, booking);
        } catch {
          // Silently fail
        }
      }
    },
    [updateBooking, incrementUnread],
  );

  /**
   * Handle notifee foreground events (tap on local notification)
   */
  const handleNotifeeEvent = useCallback(
    async ({type, detail}: {type: EventType; detail: any}) => {
      if (
        type === EventType.ACTION_PRESS ||
        type === EventType.PRESS
      ) {
        const notificationData = detail.notification?.data;
        if (!notificationData) return;

        const notificationType = (notificationData.type as NotificationType) || 'GENERAL';
        const handler = notificationHandlers[notificationType];

        if (handler) {
          handler(notificationData as Record<string, string>, navigation);
        } else {
          const route = getDeepLinkRoute(notificationType);
          const params = getDeepLinkParams(
            notificationType,
            notificationData.bookingId || '',
          );
          navigation.navigate(route as never, params as never);
        }
      }
    },
    [navigation],
  );

  /**
   * Register FCM token with backend
   */
  const registerToken = useCallback(async () => {
    try {
      const token = await messaging().getToken();
      if (token) {
        await notificationApi.registerFcmToken(token);
        console.log('[PushNotifications] FCM token registered:', token);
      }
    } catch (err) {
      console.error('[PushNotifications] Token registration failed:', err);
    }
  }, []);

  // ============================
  // Setup on mount
  // ============================
  useEffect(() => {
    let unsubscribeForeground: (() => void) | undefined;
    let unsubscribeBackground: (() => void) | undefined;
    let unsubscribeNotifee: (() => void) | undefined;
    let unsubscribeTokenRefresh: (() => void) | undefined;
    let appStateSubscription: any;

    const setup = async () => {
      // 1. Request permission
      const granted = await requestNotificationPermission();
      if (!granted) {
        console.log('[PushNotifications] Permission denied');
        return;
      }

      // 2. Create notification channels (Android)
      await createNotificationChannels();

      // 3. Register token
      await registerToken();

      // 4. Check if app was opened from quit state (notification tap)
      const initialMessage = await messaging().getInitialNotification();
      if (initialMessage) {
        console.log(
          '[PushNotifications] App opened from quit state via notification',
        );
        // Delay to ensure navigator is ready
        setTimeout(() => {
          handleNotificationTap(initialMessage);
        }, 1000);
      }

      // 5. Handle background tap (app was backgrounded)
      unsubscribeBackground = messaging().onNotificationOpenedApp(
        handleNotificationTap,
      );

      // 6. Handle foreground messages
      unsubscribeForeground = messaging().onMessage(
        handleForegroundMessage,
      );

      // 7. Handle notifee events
      unsubscribeNotifee = notifee.onForegroundEvent(handleNotifeeEvent);

      // 8. Handle token refresh
      unsubscribeTokenRefresh = messaging().onTokenRefresh(async newToken => {
        console.log('[PushNotifications] Token refreshed:', newToken);
        try {
          await notificationApi.registerFcmToken(newToken);
        } catch (err) {
          console.error('[PushNotifications] Refresh token registration failed:', err);
        }
      });

      // 9. Track app state for badge sync
      appStateSubscription = AppState.addEventListener(
        'change',
        async nextAppState => {
          if (
            appStateRef.current.match(/inactive|background/) &&
            nextAppState === 'active'
          ) {
            // App came to foreground - sync unread count
            try {
              const count = await chatApi.getUnreadCount();
              useStore.getState().setUnreadTotal(count);
            } catch {
              // Silently fail
            }
          }
          appStateRef.current = nextAppState;
        },
      );
    };

    setup();

    return () => {
      unsubscribeForeground?.();
      unsubscribeBackground?.();
      unsubscribeNotifee?.();
      unsubscribeTokenRefresh?.();
      appStateSubscription?.remove();
    };
  }, [
    registerToken,
    handleNotificationTap,
    handleForegroundMessage,
    handleNotifeeEvent,
  ]);

  return {
    registerToken,
  };
};

export default usePushNotifications;
