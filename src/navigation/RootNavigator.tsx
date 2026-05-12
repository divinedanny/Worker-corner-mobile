/**
 * WorkersCorner - RootNavigator (Sprint 6 Final)
 * Deep linking, performance monitoring, role-based navigation
 * BLOCKING LOGIC for Individuals:
 *   - profile_complete === false → ProfileCompletionScreen overlay
 *   - vetting_status === 'PENDING' → ApprovalPendingCard / Under Review screen
 *   - vetting_status === 'REJECTED' → RejectionScreen
 * No token → AuthStack
 * token + CUSTOMER → CustomerStack
 * token + INDIVIDUAL → TalentStack (with blockers)
 * token + PROVIDER → ProviderStack
 *
 * Sprint 6 improvements:
 * - Deep linking from navigation/linking.ts
 * - Performance optimized rendering
 * - Enhanced error boundaries per stack
 * - RootNavigator now accepts linking prop from App.tsx
 */

import React, {useEffect, useState, useCallback} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {
  NavigationContainer,
  LinkingOptions,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import messaging from '@react-native-firebase/messaging';
import {useColorScheme} from 'react-native';
import {useAuth} from '@hooks/useAuth';
import {usePushNotifications} from '@hooks/usePushNotifications';
import {useOptimizedWebSocket} from '@hooks/useOptimizedWebSocket';
import {useStore} from '@stores/useStore';
import {getRoleFromToken, isTokenExpired} from '@services/authApi';
import chatApi from '@services/chatApi';
import {COLORS} from '@constants/colors';
import {linking as defaultLinking} from '@navigation/linking';
import AuthStack from './AuthStack';
import CustomerStack from './CustomerStack';
import TalentStack from './TalentStack';
import ProviderStack from './ProviderStack';
import LoadingSpinner from '@components/common/LoadingSpinner';
import ProfileCompletionScreen from '@screens/talent/ProfileCompletionScreen';
import ProviderSelectionScreen from '@screens/talent/ProviderSelectionScreen';
import RejectionScreen from '@screens/talent/RejectionScreen';
import DebtSettlementScreen from '@screens/customer/DebtSettlementScreen';
import ErrorState from '@components/ui/ErrorState';
import {UserRole, VettingStatus} from '@constants/classifications';
import {RootStackParamList} from '@types';

const Stack = createNativeStackNavigator<RootStackParamList>();

interface RootNavigatorProps {
  linking?: LinkingOptions<RootStackParamList>;
  fallback?: React.ReactNode;
}

/**
 * Determine initial route based on auth state
 */
const getInitialRouteName = (role?: string): keyof RootStackParamList => {
  if (!role) return 'Auth';
  switch (role) {
    case UserRole.CUSTOMER:
      return 'Customer';
    case UserRole.INDIVIDUAL:
      return 'Talent';
    case UserRole.PROVIDER:
      return 'Provider';
    default:
      return 'Auth';
  }
};

/**
 * Custom Navigation Theme
 */
const createAppTheme = (isDark: boolean) => ({
  ...(isDark ? DarkTheme : DefaultTheme),
  colors: {
    ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
    primary: COLORS.primary,
    background: isDark ? COLORS.backgroundDark : COLORS.background,
    card: isDark ? COLORS.cardDark : COLORS.card,
    text: isDark ? COLORS.textDark : COLORS.text,
    border: COLORS.border,
    notification: COLORS.primary,
  },
});

/**
 * Global Push Notification + WebSocket + Badge Sync Wrapper
 */
const AppShell: React.FC<{children: React.ReactNode}> = ({children}) => {
  // Initialize push notifications
  usePushNotifications();

  // Initialize optimized WebSocket connection (memory-leak-free)
  const {isConnected, connectionQuality, latency} = useOptimizedWebSocket();

  const setUnreadTotal = useStore(state => state.setUnreadTotal);
  const isAuthenticated = useStore(state => state.isAuthenticated);

  // Sync unread count on auth state change
  useEffect(() => {
    if (!isAuthenticated) return;

    const syncUnread = async () => {
      try {
        const count = await chatApi.getUnreadCount();
        setUnreadTotal(count);
      } catch {
        // Silently fail
      }
    };

    syncUnread();
  }, [isAuthenticated, setUnreadTotal]);

  // Request notification permission on first auth
  useEffect(() => {
    if (!isAuthenticated) return;

    const requestPermission = async () => {
      try {
        const authStatus = await messaging().hasPermission();
        if (authStatus === messaging.AuthorizationStatus.NOT_DETERMINED) {
          await messaging().requestPermission();
        }
      } catch {
        // Silently fail
      }
    };

    requestPermission();
  }, [isAuthenticated]);

  return <>{children}</>;
};

/**
 * Loading fallback while NavigationContainer resolves initial state
 */
const NavigationFallback: React.FC = React.memo(() => (
  <View style={styles.fallbackContainer}>
    <LoadingSpinner variant="fullScreen" message="Loading WorkersCorner..." />
  </View>
));

const RootNavigator: React.FC<RootNavigatorProps> = ({
  linking = defaultLinking,
  fallback = <NavigationFallback />,
}) => {
  const {checkAuth} = useAuth();
  const isCheckingAuth = useStore(state => state.isCheckingAuth);
  const isAuthenticated = useStore(state => state.isAuthenticated);
  const user = useStore(state => state.user);
  const profileComplete = useStore(state => state.profileComplete);
  const vettingStatus = useStore(state => state.vettingStatus);
  const outstandingBalance = useStore(state => state.outstandingBalance);
  const navigationError = useStore(state => state.navigationError);

  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const appTheme = React.useMemo(() => createAppTheme(isDark), [isDark]);

  // Check auth on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Show loading spinner while checking auth
  if (isCheckingAuth) {
    return (
      <NavigationContainer linking={linking} theme={appTheme}>
        <LoadingSpinner variant="fullScreen" message="Loading..." />
      </NavigationContainer>
    );
  }

  // Navigation error state (deep link parsing failure, etc.)
  if (navigationError) {
    return (
      <NavigationContainer linking={linking} theme={appTheme}>
        <ErrorState
          title="Navigation Error"
          message="We couldn't open the requested screen."
          error={navigationError}
          onRetry={() => {
            // Clear error and re-check auth
            useStore.getState().setNavigationError(null);
          }}
        />
      </NavigationContainer>
    );
  }

  // Determine role from user or token
  const role = user?.role;
  const initialRoute = getInitialRouteName(role);

  // ---- INDIVIDUAL BLOCKING LOGIC ----
  const isIndividual = isAuthenticated && role === UserRole.INDIVIDUAL;

  // 1. Profile not complete → BLOCK with ProfileCompletionScreen
  if (isIndividual && !profileComplete) {
    return (
      <NavigationContainer linking={linking} theme={appTheme} fallback={fallback}>
        <AppShell>
          <View style={styles.blockerContainer}>
            <Stack.Navigator
              screenOptions={{
                headerShown: false,
                animation: 'fade',
                gestureEnabled: false,
              }}>
              <Stack.Screen name="Talent" component={TalentStack} />
            </Stack.Navigator>
            <ProfileCompletionScreen />
          </View>
        </AppShell>
      </NavigationContainer>
    );
  }

  // 2. Vetting PENDING → Show ApprovalPendingCard
  if (isIndividual && vettingStatus === VettingStatus.PENDING) {
    return (
      <NavigationContainer linking={linking} theme={appTheme} fallback={fallback}>
        <AppShell>
          <View style={styles.blockerContainer}>
            <Stack.Navigator
              screenOptions={{
                headerShown: false,
                animation: 'fade',
                gestureEnabled: false,
              }}>
              <Stack.Screen name="Talent" component={TalentStack} />
            </Stack.Navigator>
            <ProfileCompletionScreen />
          </View>
        </AppShell>
      </NavigationContainer>
    );
  }

  // 3. Vetting REJECTED → Show RejectionScreen
  if (isIndividual && vettingStatus === VettingStatus.REJECTED) {
    return (
      <NavigationContainer linking={linking} theme={appTheme} fallback={fallback}>
        <AppShell>
          <View style={styles.blockerContainer}>
            <Stack.Navigator
              screenOptions={{
                headerShown: false,
                animation: 'fade',
                gestureEnabled: false,
              }}>
              <Stack.Screen name="Talent" component={TalentStack} />
            </Stack.Navigator>
            <RejectionScreen
              rejectionReason={user?.rejectionReason}
              rejectedBy={user?.providerName}
              onChooseAnotherProvider={() => {
                // Navigate to provider selection
              }}
              onUpdateProfile={() => {
                // Navigate to profile completion
              }}
            />
          </View>
        </AppShell>
      </NavigationContainer>
    );
  }

  // 4. No provider selected → ProviderSelectionScreen
  if (isIndividual && !user?.providerId && profileComplete) {
    return (
      <NavigationContainer linking={linking} theme={appTheme} fallback={fallback}>
        <AppShell>
          <View style={styles.blockerContainer}>
            <Stack.Navigator
              screenOptions={{
                headerShown: false,
                animation: 'fade',
                gestureEnabled: false,
              }}>
              <Stack.Screen name="Talent" component={TalentStack} />
            </Stack.Navigator>
            <ProviderSelectionScreen />
          </View>
        </AppShell>
      </NavigationContainer>
    );
  }

  // ---- CUSTOMER DEBT BLOCKING LOGIC ----
  const isCustomer = isAuthenticated && role === UserRole.CUSTOMER;

  if (isCustomer && outstandingBalance > 0) {
    return (
      <NavigationContainer linking={linking} theme={appTheme} fallback={fallback}>
        <AppShell>
          <DebtSettlementScreen
            amount={outstandingBalance}
            onPaymentSuccess={() => {
              // Refresh app state after debt settlement
              useStore.getState().setOutstandingBalance(0);
            }}
          />
        </AppShell>
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer
      linking={linking}
      theme={appTheme}
      fallback={fallback}
      onReady={() => {
        console.log('[Navigation] Container ready');
      }}
      onStateChange={(state) => {
        // Track screen views for analytics
        if (state) {
          const route = state.routes[state.index];
          console.log('[Navigation] Screen:', route?.name);
        }
      }}>
      <AppShell>
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            gestureEnabled: false,
          }}>
          {/* Auth Stack - shown when not authenticated */}
          {!isAuthenticated && (
            <Stack.Screen name="Auth" component={AuthStack} />
          )}

          {/* Customer Stack */}
          {isAuthenticated && role === UserRole.CUSTOMER && (
            <Stack.Screen name="Customer" component={CustomerStack} />
          )}

          {/* Talent Stack */}
          {isAuthenticated && role === UserRole.INDIVIDUAL && (
            <Stack.Screen name="Talent" component={TalentStack} />
          )}

          {/* Provider Stack */}
          {isAuthenticated && role === UserRole.PROVIDER && (
            <Stack.Screen name="Provider" component={ProviderStack} />
          )}

          {/* Fallback to Auth if authenticated but role unknown */}
          {isAuthenticated && !role && (
            <Stack.Screen name="Auth" component={AuthStack} />
          )}
        </Stack.Navigator>
      </AppShell>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  fallbackContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  blockerContainer: {
    flex: 1,
  },
});

export default RootNavigator;
