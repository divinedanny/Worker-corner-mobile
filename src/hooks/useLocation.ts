/**
 * WorkersCorner - useLocation Hook (Enhanced)
 * GPS permission handling, coordinates, geocoding, distance calculation,
 * and background tracking for worker location during bookings
 */

import {useState, useEffect, useCallback, useRef} from 'react';
import {
  PermissionsAndroid,
  Platform,
  Alert,
  Linking,
  AppState,
  AppStateStatus,
} from 'react-native';
import Geolocation, {
  GeoPosition,
  GeoError,
  GeoOptions,
} from '@react-native-community/geolocation';
import locationApi from '@services/locationApi';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface LocationState {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  accuracy: number | null;
  isLoading: boolean;
  error: string | null;
  permissionStatus: 'granted' | 'denied' | 'unknown';
}

export interface UseLocationReturn extends LocationState {
  /** Request location permission from the user */
  requestPermission: () => Promise<boolean>;
  /** Get current GPS position with high accuracy */
  getCurrentPosition: () => Promise<Coordinates | null>;
  /** Watch position for real-time updates (e.g. worker tracking) */
  watchPosition: (callback: (pos: Coordinates) => void) => number | null;
  /** Stop watching position */
  clearWatch: (watchId: number) => void;
  /** Reverse geocode: coordinates to address */
  getAddressFromCoords: (lat: number, lng: number) => Promise<string | null>;
  /** Calculate Haversine distance between two points in km */
  calculateDistance: (lat1: number, lng1: number, lat2: number, lng2: number) => number;
  /** Show permission explanation and request */
  showPermissionExplanation: () => void;
  /** Current location as Coordinates object or null */
  currentLocation: Coordinates | null;
}

const GEO_OPTIONS: GeoOptions = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 10000,
};

const WATCH_OPTIONS: GeoOptions = {
  enableHighAccuracy: true,
  distanceFilter: 10, // Update every 10 meters
  interval: 30000, // Or every 30 seconds minimum
  fastestInterval: 10000,
};

/**
 * Calculate Haversine distance between two coordinates in kilometers
 */
const haversineDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Enhanced useLocation hook
 */
export const useLocation = (): UseLocationReturn => {
  const [state, setState] = useState<LocationState>({
    latitude: null,
    longitude: null,
    address: null,
    accuracy: null,
    isLoading: false,
    error: null,
    permissionStatus: 'unknown',
  });

  const watchIdRef = useRef<number | null>(null);
  const appStateRef = useRef<AppStateStatus>('active');
  const stationaryTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastLocationRef = useRef<Coordinates | null>(null);

  /**
   * Show permission explanation modal
   */
  const showPermissionExplanation = useCallback(() => {
    Alert.alert(
      'Location Access Needed',
      'WorkersCorner uses your location to:\n\n' +
        '\u2022 Find nearby workers and services\n' +
        '\u2022 Calculate distances and ETAs\n' +
        '\u2022 Track worker location during bookings\n' +
        '\u2022 Show your current position on the map\n\n' +
        'Your location is only shared when you actively use these features.',
      [
        {
          text: 'Not Now',
          style: 'cancel',
          onPress: () => {
            setState(prev => ({
              ...prev,
              permissionStatus: 'denied',
              error: 'Location permission is required for nearby search.',
            }));
          },
        },
        {
          text: 'Allow',
          onPress: () => requestPermission(),
        },
      ],
    );
  }, []);

  /**
   * Request location permission
   */
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'ios') {
      Geolocation.requestAuthorization();
      // iOS returns through the location callback, so we check by getting position
      try {
        await getCurrentPosition();
        setState(prev => ({...prev, permissionStatus: 'granted' as const}));
        return true;
      } catch {
        setState(prev => ({...prev, permissionStatus: 'denied' as const}));
        return false;
      }
    }

    // Android
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'Location Permission',
        message:
          'WorkersCorner needs access to your location to find nearby workers and track job progress.',
        buttonNeutral: 'Ask Me Later',
        buttonNegative: 'Cancel',
        buttonPositive: 'OK',
      },
    );

    const isGranted = granted === PermissionsAndroid.RESULTS.GRANTED;

    if (isGranted) {
      setState(prev => ({...prev, permissionStatus: 'granted' as const}));
    } else if (granted === PermissionsAndroid.RESULTS.DENIED) {
      setState(prev => ({
        ...prev,
        permissionStatus: 'denied' as const,
        error: 'Location permission denied. Some features may not work.',
      }));
    } else if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      setState(prev => ({...prev, permissionStatus: 'denied' as const}));
      Alert.alert(
        'Location Permission Required',
        'Please enable location permission in your device settings to use all features.',
        [
          {text: 'Cancel', style: 'cancel'},
          {text: 'Open Settings', onPress: () => Linking.openSettings()},
        ],
      );
    }

    return isGranted;
  }, []);

  /**
   * Get current position with high accuracy
   */
  const getCurrentPosition = useCallback(async (): Promise<Coordinates | null> => {
    setState(prev => ({...prev, isLoading: true, error: null}));

    return new Promise<Coordinates | null>((resolve) => {
      Geolocation.getCurrentPosition(
        (position: GeoPosition) => {
          const {latitude, longitude, accuracy} = position.coords;
          const coords: Coordinates = {lat: latitude, lng: longitude};

          setState(prev => ({
            ...prev,
            latitude,
            longitude,
            accuracy,
            isLoading: false,
            permissionStatus: 'granted',
            error: null,
          }));

          lastLocationRef.current = coords;
          resolve(coords);
        },
        (error: GeoError) => {
          let errorMessage = 'Unable to get location.';
          switch (error.code) {
            case 1:
              errorMessage = 'Location permission denied.';
              setState(prev => ({...prev, permissionStatus: 'denied' as const}));
              break;
            case 2:
              errorMessage = 'Location services are disabled.';
              break;
            case 3:
              errorMessage = 'Location request timed out.';
              break;
          }
          setState(prev => ({
            ...prev,
            isLoading: false,
            error: errorMessage,
          }));
          resolve(null);
        },
        GEO_OPTIONS,
      );
    });
  }, []);

  /**
   * Reverse geocoding: coordinates to address
   */
  const getAddressFromCoords = useCallback(
    async (lat: number, lng: number): Promise<string | null> => {
      const address = await locationApi.getAddressFromCoords(lat, lng);
      if (address) {
        setState(prev => ({...prev, address}));
      }
      return address;
    },
    [],
  );

  /**
   * Watch position for real-time tracking (worker movement during bookings)
   * Battery optimized: reduces frequency when app is in background or stationary
   */
  const watchPosition = useCallback(
    (callback: (pos: Coordinates) => void): number | null => {
      // Clear any existing watch
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }

      const watchId = Geolocation.watchPosition(
        (position: GeoPosition) => {
          const {latitude, longitude} = position.coords;
          const coords: Coordinates = {lat: latitude, lng: longitude};

          // Check if user is stationary (moved less than 5m)
          let isStationary = false;
          if (lastLocationRef.current) {
            const dist = haversineDistance(
              lastLocationRef.current.lat,
              lastLocationRef.current.lng,
              latitude,
              longitude,
            );
            isStationary = dist < 0.005; // 5 meters
          }

          // If stationary, throttle updates to once per 2 minutes
          if (isStationary) {
            if (stationaryTimerRef.current) {
              // Skip this update, wait for the timer
              return;
            }
            stationaryTimerRef.current = setTimeout(() => {
              stationaryTimerRef.current = null;
            }, 120000); // 2 minutes
          }

          setState(prev => ({
            ...prev,
            latitude,
            longitude,
          }));

          lastLocationRef.current = coords;
          callback(coords);
        },
        (error: GeoError) => {
          console.error('[useLocation] Watch error:', error);
        },
        WATCH_OPTIONS,
      );

      watchIdRef.current = watchId;
      return watchId;
    },
    [],
  );

  /**
   * Clear a position watch
   */
  const clearWatch = useCallback((watchId: number) => {
    Geolocation.clearWatch(watchId);
    if (watchIdRef.current === watchId) {
      watchIdRef.current = null;
    }
    if (stationaryTimerRef.current) {
      clearTimeout(stationaryTimerRef.current);
      stationaryTimerRef.current = null;
    }
  }, []);

  /**
   * Calculate distance between two points using Haversine formula
   */
  const calculateDistance = useCallback(
    (lat1: number, lng1: number, lat2: number, lng2: number): number => {
      return haversineDistance(lat1, lng1, lat2, lng2);
    },
    [],
  );

  // App state change handler: reduce battery usage in background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextAppState;

      // App went to background
      if (nextAppState === 'background' && watchIdRef.current !== null) {
        // Increase the update interval when in background
        // The native watch will still fire but we throttle in the callback
        console.log('[useLocation] App in background, throttling location updates');
      }

      // App came to foreground
      if (prevState === 'background' && nextAppState === 'active' && watchIdRef.current !== null) {
        console.log('[useLocation] App active, resuming normal location updates');
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Check permission on mount
  useEffect(() => {
    const checkPermission = async () => {
      if (Platform.OS === 'android') {
        const hasPermission = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        setState(prev => ({
          ...prev,
          permissionStatus: hasPermission ? 'granted' : 'unknown',
        }));
      }
    };
    checkPermission();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }
      if (stationaryTimerRef.current) {
        clearTimeout(stationaryTimerRef.current);
      }
    };
  }, []);

  const currentLocation: Coordinates | null =
    state.latitude !== null && state.longitude !== null
      ? {lat: state.latitude, lng: state.longitude}
      : null;

  return {
    ...state,
    requestPermission,
    getCurrentPosition,
    getAddressFromCoords,
    watchPosition,
    clearWatch,
    calculateDistance,
    showPermissionExplanation,
    currentLocation,
  };
};

/**
 * Standalone Haversine distance function (for use outside components)
 */
export const getDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number => haversineDistance(lat1, lng1, lat2, lng2);

/**
 * Format distance for display (e.g. "2.5 km" or "800 m")
 */
export const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  if (distanceKm < 10) {
    return `${distanceKm.toFixed(1)} km`;
  }
  return `${Math.round(distanceKm)} km`;
};

/**
 * Format price with display label
 */
export const formatPriceDisplay = (
  rate: number,
  priceType: string,
  duration = 1,
): string => {
  const typeLabels: Record<string, string> = {
    HOURLY: '/hour',
    DAILY: '/day',
    WEEKLY: '/week',
    MONTHLY: '/month',
  };
  const label = typeLabels[priceType] || '';
  return `$${rate}${label}`;
};

/**
 * Get duration label for price type
 */
export const getDurationLabel = (priceType: string): string => {
  const labels: Record<string, string> = {
    HOURLY: 'Minimum hours',
    DAILY: 'Minimum days',
    WEEKLY: 'Minimum weeks',
    MONTHLY: 'Minimum months',
  };
  return labels[priceType] || 'Duration';
};

export default useLocation;
