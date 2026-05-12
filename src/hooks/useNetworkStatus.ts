/**
 * WorkersCorner - useNetworkStatus Hook
 * Network connectivity detection with reachability checking
 * Sprint 6: Offline/online state management
 */

import {useState, useEffect, useCallback, useRef} from 'react';
import NetInfo, {
  NetInfoState,
  NetInfoChangeHandler,
} from '@react-native-community/netinfo';

export interface NetworkStatus {
  /** Whether device has a network connection */
  isConnected: boolean;
  /** Whether internet is actually reachable */
  isInternetReachable: boolean | null;
  /** Connection type (wifi, cellular, etc.) */
  connectionType: string;
  /** Whether connection is metered (cellular) */
  isMetered: boolean;
  /**
   * Register a callback for when connection is restored
   * Returns unsubscribe function
   */
  onConnectionRestored: (callback: () => void) => () => void;
}

/**
 * Hook for monitoring network connectivity status
 *
 * @example
 * const {isConnected, isInternetReachable} = useNetworkStatus();
 * if (!isConnected) return <OfflineBanner />;
 */
export const useNetworkStatus = (): NetworkStatus => {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState<boolean | null>(true);
  const [connectionType, setConnectionType] = useState<string>('unknown');
  const [isMetered, setIsMetered] = useState(false);

  // Store callbacks for connection restored event
  const restoredCallbacksRef = useRef<Set<() => void>>(new Set());

  const onConnectionRestored = useCallback((callback: () => void) => {
    restoredCallbacksRef.current.add(callback);
    return () => {
      restoredCallbacksRef.current.delete(callback);
    };
  }, []);

  useEffect(() => {
    let wasOffline = false;

    const handleNetInfoChange: NetInfoChangeHandler = (state: NetInfoState) => {
      const connected = state.isConnected ?? false;
      const reachable = state.isInternetReachable;
      const type = state.type;
      const metered = state.details && 'isConnectionExpensive' in state.details
        ? !!state.details.isConnectionExpensive
        : false;

      setIsConnected(connected);
      setIsInternetReachable(reachable);
      setConnectionType(type);
      setIsMetered(metered);

      // Track transitions from offline to online
      if (wasOffline && connected && reachable) {
        console.log('[NetworkStatus] Connection restored');
        restoredCallbacksRef.current.forEach(cb => {
          try {
            cb();
          } catch (e) {
            console.error('[NetworkStatus] Callback error:', e);
          }
        });
      }

      wasOffline = !connected || !reachable;
    };

    // Get initial state
    NetInfo.fetch().then(handleNetInfoChange);

    // Subscribe to changes
    const unsubscribe = NetInfo.addEventListener(handleNetInfoChange);

    return () => {
      unsubscribe();
    };
  }, []);

  return {
    isConnected,
    isInternetReachable,
    connectionType,
    isMetered,
    onConnectionRestored,
  };
};

export default useNetworkStatus;
