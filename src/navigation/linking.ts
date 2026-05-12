/**
 * WorkersCorner - Deep Linking Configuration
 * Universal / App Link routing for all user roles
 * Handles web URLs (https://workerscorner.com) and app scheme (workerscorner://)
 * Sprint 6: Enhanced with all nested screen routes
 */

import {LinkingOptions} from '@react-navigation/native';
import {RootStackParamList} from '@types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['workerscorner://', 'https://workerscorner.com'],
  config: {
    screens: {
      Auth: {
        screens: {
          Login: 'login',
          Register: 'register',
          ForgotPassword: 'forgot-password',
        },
      },
      Customer: {
        screens: {
          Home: 'home',
          Search: 'search',
          ServiceDetail: 'service/:serviceId',
          BookingCheckout: 'book/:serviceId',
          BookingTracking: 'booking/:bookingId',
          Chat: 'chat/:threadId',
          ChatList: 'messages',
          Profile: 'profile',
        },
      },
      Talent: {
        screens: {
          Dashboard: 'dashboard',
          TalentBookings: 'bookings',
          Execution: 'execution/:bookingId',
          AddService: 'service/new',
          MyServices: 'services',
          Chat: 'chat/:threadId',
        },
      },
      Provider: {
        screens: {
          Dashboard: 'dashboard',
          ProviderBookings: 'bookings',
          ProviderIndividuals: 'individuals',
          Chat: 'chat/:threadId',
        },
      },
    },
  },

  /**
   * Custom getInitialURL to handle app launched from killed state
   * via push notification tap
   */
  getInitialURL: async () => {
    // Check for deep link that launched the app
    // Firebase handles this natively, but we can add custom logic here
    return null;
  },

  /**
   * Subscribe to incoming links while app is in foreground/background
   */
  subscribe: (_listener: (url: string) => void) => {
    // Return cleanup function
    return () => {
      // Cleanup handled by Firebase messaging subscriptions in usePushNotifications
    };
  },

  /**
   * Custom function to get the path from a URL
   */
  getPathFromState: (state, config) => {
    // Default implementation handles most cases
    // We can add custom path resolution here if needed
    return require('@react-navigation/native').getPathFromState(state, config);
  },

  /**
   * Custom function to parse a URL into state
   */
  getStateFromPath: (path, options) => {
    // Handle legacy URL formats
    if (path.startsWith('/app/')) {
      path = path.replace('/app/', '');
    }

    // Handle invite links
    if (path.startsWith('invite/')) {
      const code = path.replace('invite/', '');
      return {
        routes: [
          {
            name: 'Auth' as const,
            state: {
              routes: [
                {
                  name: 'Register' as const,
                  params: {inviteCode: code},
                },
              ],
            },
          },
        ],
      };
    }

    // Handle reset password links
    if (path.startsWith('reset-password/')) {
      const token = path.replace('reset-password/', '');
      return {
        routes: [
          {
            name: 'Auth' as const,
            state: {
              routes: [
                {
                  name: 'ForgotPassword' as const,
                  params: {token},
                },
              ],
            },
          },
        ],
      };
    }

    return require('@react-navigation/native').getStateFromPath(path, options);
  },
};

/**
 * Deep link route builder helpers
 * Use these to generate deep links from notification data
 */
export const deepLinkRoutes = {
  auth: {
    login: () => 'workerscorner://login',
    register: (inviteCode?: string) =>
      `workerscorner://register${inviteCode ? `?inviteCode=${inviteCode}` : ''}`,
    forgotPassword: (token?: string) =>
      `workerscorner://forgot-password${token ? `?token=${token}` : ''}`,
  },
  customer: {
    home: () => 'workerscorner://home',
    search: (query?: string) =>
      `workerscorner://search${query ? `?q=${encodeURIComponent(query)}` : ''}`,
    serviceDetail: (serviceId: string) => `workerscorner://service/${serviceId}`,
    book: (serviceId: string) => `workerscorner://book/${serviceId}`,
    bookingTracking: (bookingId: string) => `workerscorner://booking/${bookingId}`,
    chat: (threadId: string) => `workerscorner://chat/${threadId}`,
    messages: () => 'workerscorner://messages',
    profile: () => 'workerscorner://profile',
  },
  talent: {
    dashboard: () => 'workerscorner://dashboard',
    bookings: () => 'workerscorner://bookings',
    execution: (bookingId: string) => `workerscorner://execution/${bookingId}`,
    addService: () => 'workerscorner://service/new',
    myServices: () => 'workerscorner://services',
    chat: (threadId: string) => `workerscorner://chat/${threadId}`,
  },
  provider: {
    dashboard: () => 'workerscorner://dashboard',
    bookings: () => 'workerscorner://bookings',
    individuals: () => 'workerscorner://individuals',
    chat: (threadId: string) => `workerscorner://chat/${threadId}`,
  },
} as const;

/**
 * Get screen name from deep link URL
 * Used for analytics and logging
 */
export const getScreenFromDeepLink = (url: string): string | null => {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\//, '');

    const pathToScreen: Record<string, string> = {
      login: 'LoginScreen',
      register: 'RegisterScreen',
      'forgot-password': 'ForgotPasswordScreen',
      home: 'HomeScreen',
      search: 'SearchScreen',
      'service/:serviceId': 'ServiceDetailScreen',
      'book/:serviceId': 'BookingCheckoutScreen',
      'booking/:bookingId': 'BookingTrackingScreen',
      'chat/:threadId': 'ChatScreen',
      messages: 'ChatListScreen',
      profile: 'CustomerProfileScreen',
      dashboard: 'DashboardScreen',
      'service/new': 'AddServiceScreen',
      services: 'MyServicesScreen',
      'execution/:bookingId': 'ExecutionScreen',
      individuals: 'ProviderIndividualsScreen',
    };

    // Try exact match first, then pattern match
    if (pathToScreen[path]) {
      return pathToScreen[path];
    }

    // Pattern match dynamic segments
    if (path.startsWith('service/')) return 'ServiceDetailScreen';
    if (path.startsWith('book/')) return 'BookingCheckoutScreen';
    if (path.startsWith('booking/')) return 'BookingTrackingScreen';
    if (path.startsWith('chat/')) return 'ChatScreen';
    if (path.startsWith('execution/')) return 'ExecutionScreen';

    return null;
  } catch {
    return null;
  }
};

/**
 * Validate if a URL matches our deep link prefixes
 */
export const isValidDeepLink = (url: string): boolean => {
  return linking.prefixes?.some(prefix => url.startsWith(prefix)) ?? false;
};

export default linking;
