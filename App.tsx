/**
 * WorkersCorner - Root App Component (Sprint 6 Final)
 * Universal linking, performance monitoring, offline detection,
 * error boundary, safe area, and gesture handler
 */

import React, {useEffect, useState, useCallback} from 'react';
import {
  StatusBar,
  useColorScheme,
  LogBox,
  AppState,
  AppStateStatus,
} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import RootNavigator from '@navigation/RootNavigator';
import {linking} from '@navigation/linking';
import ErrorBoundary from '@components/common/ErrorBoundary';
import {OfflineBanner} from '@components/ui/OfflineBanner';
import {useNetworkStatus} from '@hooks/useNetworkStatus';
import {useStore} from '@stores/useStore';
import {prefetchCriticalData, PERFORMANCE_TARGETS} from '@utils/performance';

// Ignore known non-critical warnings
LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
  'ViewPropTypes will be removed from React Native',
  'Animated: `useNativeDriver` was not specified',
  // FlashList warnings (expected during migration)
  'FlashList does not support',
]);

/**
 * Loading screen shown while NavigationContainer is resolving deep links
 */
const LoadingScreen: React.FC = React.memo(() => {
  const colorScheme = useColorScheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colorScheme === 'dark' ? '#000' : '#fff',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <ActivityIndicator size="large" color="#007AFF" />
      <Text style={{marginTop: 16, fontSize: 16, color: '#666'}}>
        Loading WorkersCorner...
      </Text>
    </View>
  );
});

/**
 * Performance monitoring wrapper
 * Tracks app launch time and screen transitions
 */
const usePerformanceMonitor = () => {
  const [appLaunchTime, setAppLaunchTime] = useState<number>(0);

  useEffect(() => {
    const launchStart = global.__APP_LAUNCH_START__ || performance.now();
    const measureLaunch = () => {
      const launchEnd = performance.now();
      const totalTime = launchEnd - launchStart;
      setAppLaunchTime(totalTime);
      console.log(`[Performance] App launch: ${totalTime.toFixed(0)}ms`);

      if (totalTime > PERFORMANCE_TARGETS.MAP_LOAD_TIME_MS) {
        console.warn('[Performance] Slow app launch detected');
      }
    };

    // Measure after first paint
    requestAnimationFrame(measureLaunch);
  }, []);

  return {appLaunchTime};
};

/**
 * App state monitor - tracks background/foreground transitions
 */
const useAppStateMonitor = () => {
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      console.log(`[AppState] Transition: ${appState} -> ${nextAppState}`);
      setAppState(nextAppState);
    });

    return () => subscription.remove();
  }, [appState]);

  return appState;
};

import {View, Text, ActivityIndicator} from 'react-native';

const App: React.FC = () => {
  const systemColorScheme = useColorScheme();
  const setColorScheme = useStore(state => state.setColorScheme);
  const isAuthenticated = useStore(state => state.isAuthenticated);

  // Performance monitoring
  const {appLaunchTime} = usePerformanceMonitor();

  // App state tracking
  const appState = useAppStateMonitor();

  // Network status
  const {isConnected, isInternetReachable} = useNetworkStatus();

  // Sync system color scheme
  useEffect(() => {
    setColorScheme(systemColorScheme === 'dark' ? 'dark' : 'light');
  }, [systemColorScheme, setColorScheme]);

  // Prefetch critical data after auth check completes
  useEffect(() => {
    if (isAuthenticated && appState === 'active') {
      prefetchCriticalData();
    }
  }, [isAuthenticated, appState]);

  // Measure launch in dev mode
  useEffect(() => {
    if (__DEV__) {
      console.log('[Performance] Launch target:', PERFORMANCE_TARGETS.MAP_LOAD_TIME_MS + 'ms');
    }
  }, [appLaunchTime]);

  const isOffline = !isConnected || isInternetReachable === false;

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <StatusBar
            barStyle={systemColorScheme === 'dark' ? 'light-content' : 'dark-content'}
            backgroundColor="transparent"
            translucent
          />

          {/* Offline indicator */}
          {isOffline && <OfflineBanner />}

          {/* Root navigator with deep linking */}
          <RootNavigator
            linking={linking}
            fallback={<LoadingScreen />}
          />
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

// Set launch start time as early as possible
global.__APP_LAUNCH_START__ = global.__APP_LAUNCH_START__ || performance.now();

export default App;
