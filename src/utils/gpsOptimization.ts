/**
 * WorkersCorner - GPS Battery Optimization
 * Throttled location updates with intelligent background/foreground handling
 * Sprint 6: Reduces battery drain during worker tracking
 */

import {AppState, AppStateStatus, Platform} from 'react-native';
import Geolocation, {GeoPosition, GeoError, GeoOptions} from '@react-native-community/geolocation';
import {throttle, debounce} from '@utils/performance';

// ============================
// Configuration
// ============================

interface GPSConfig {
  /** Update interval while moving (foreground) */
  foregroundUpdateIntervalMs: number;
  /** Update interval while moving (background) */
  backgroundUpdateIntervalMs: number;
  /** Update interval when stationary */
  stationaryUpdateIntervalMs: number;
  /** Distance threshold to consider "stationary" (km) */
  stationaryThresholdKm: number;
  /** Minimum distance between updates (meters) */
  distanceFilterMeters: number;
  /** Timeout for position requests */
  locationTimeoutMs: number;
  /** Whether to use high accuracy GPS */
  enableHighAccuracy: boolean;
  /** Battery optimization mode */
  powerMode: 'high' | 'balanced' | 'low';
}

const DEFAULT_CONFIG: GPSConfig = {
  foregroundUpdateIntervalMs: 30000,  // 30 seconds
  backgroundUpdateIntervalMs: 120000, // 2 minutes
  stationaryUpdateIntervalMs: 300000, // 5 minutes
  stationaryThresholdKm: 0.05,        // 50 meters
  distanceFilterMeters: 10,
  locationTimeoutMs: 15000,
  enableHighAccuracy: true,
  powerMode: 'balanced',
};

// Power mode presets
const POWER_MODE_CONFIGS: Record<string, Partial<GPSConfig>> = {
  high: {
    foregroundUpdateIntervalMs: 10000,  // 10 seconds
    backgroundUpdateIntervalMs: 30000,  // 30 seconds
    stationaryUpdateIntervalMs: 60000,  // 1 minute
    enableHighAccuracy: true,
    distanceFilterMeters: 5,
  },
  balanced: {
    foregroundUpdateIntervalMs: 30000,  // 30 seconds
    backgroundUpdateIntervalMs: 120000, // 2 minutes
    stationaryUpdateIntervalMs: 300000, // 5 minutes
    enableHighAccuracy: true,
    distanceFilterMeters: 10,
  },
  low: {
    foregroundUpdateIntervalMs: 60000,  // 1 minute
    backgroundUpdateIntervalMs: 300000, // 5 minutes
    stationaryUpdateIntervalMs: 600000, // 10 minutes
    enableHighAccuracy: false,
    distanceFilterMeters: 50,
  },
};

// ============================
// Types
// ============================

export interface LocationUpdate {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  altitude: number | null;
  speed: number | null;
  heading: number | null;
  timestamp: number;
  isStationary: boolean;
  distanceSinceLastKm: number;
  batteryLevel?: number;
}

export type LocationCallback = (update: LocationUpdate) => void;
export type ErrorCallback = (error: GeoError) => void;

// ============================
// Haversine Distance
// ============================

const EARTH_RADIUS_KM = 6371;

const haversineDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number => {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
};

// ============================
// GPS Optimizer Class
// ============================

/**
 * Battery-optimized GPS tracking for worker movement
 *
 * Features:
 * - Throttled updates to 30s intervals (configurable)
 * - Stationary detection (skip updates when not moving)
 * - Foreground/background awareness
 * - Power mode selection (high/balanced/low)
 * - Distance filtering (skip if moved < threshold)
 * - Intelligent accuracy based on speed
 *
 * @example
 * const gps = new GPSOptimizer('booking-123', {powerMode: 'balanced'});
 * gps.startTracking((update) => {
 *   console.log('Location:', update.latitude, update.longitude);
 * });
 * // Later...
 * gps.stopTracking();
 */
export class GPSOptimizer {
  private config: GPSConfig;
  private watchId: number | null = null;
  private appState: AppStateStatus = 'active';
  private lastLocation: {lat: number; lng: number; timestamp: number} | null = null;
  private isStationary = false;
  private stationaryTimer: NodeJS.Timeout | null = null;
  private callbacks: Set<LocationCallback> = new Set();
  private errorCallbacks: Set<ErrorCallback> = new Set();
  private appStateSubscription: any = null;
  private throttledUpdate: ((update: LocationUpdate) => void) | null = null;
  private tag: string;
  private isTracking = false;
  private totalUpdates = 0;
  private skippedUpdates = 0;
  private startTime: number = 0;

  constructor(tag: string, config?: Partial<GPSConfig>) {
    this.tag = tag;
    const powerMode = config?.powerMode || 'balanced';
    this.config = {
      ...DEFAULT_CONFIG,
      ...POWER_MODE_CONFIGS[powerMode],
      ...config,
    };

    // Create throttled update function
    this.throttledUpdate = throttle(
      (update: LocationUpdate) => {
        this.notifyCallbacks(update);
      },
      this.getCurrentInterval(),
    );
  }

  /**
   * Get current update interval based on app state
   */
  private getCurrentInterval(): number {
    if (this.appState === 'background') {
      return this.config.backgroundUpdateIntervalMs;
    }
    if (this.isStationary) {
      return this.config.stationaryUpdateIntervalMs;
    }
    return this.config.foregroundUpdateIntervalMs;
  }

  /**
   * Get current GeoOptions based on config
   */
  private getGeoOptions(): GeoOptions {
    return {
      enableHighAccuracy: this.config.enableHighAccuracy,
      distanceFilter: this.config.distanceFilterMeters,
      interval: this.getCurrentInterval(),
      fastestInterval: Math.max(5000, this.getCurrentInterval() / 2),
    };
  }

  /**
   * Notify all registered callbacks
   */
  private notifyCallbacks(update: LocationUpdate): void {
    this.totalUpdates++;
    this.callbacks.forEach(cb => {
      try {
        cb(update);
      } catch (e) {
        console.error(`[GPS:${this.tag}] Callback error:`, e);
      }
    });
  }

  /**
   * Notify error callbacks
   */
  private notifyError(error: GeoError): void {
    this.errorCallbacks.forEach(cb => {
      try {
        cb(error);
      } catch (e) {
        console.error(`[GPS:${this.tag}] Error callback error:`, e);
      }
    });
  }

  /**
   * Check if position indicates stationary state
   */
  private checkStationary(lat: number, lng: number): boolean {
    if (!this.lastLocation) return false;

    const distance = haversineDistance(
      this.lastLocation.lat,
      this.lastLocation.lng,
      lat,
      lng,
    );

    return distance < this.config.stationaryThresholdKm;
  }

  /**
   * Handle position update from Geolocation
   */
  private handlePosition = (position: GeoPosition): void => {
    const {latitude, longitude, accuracy, altitude, speed, heading} = position.coords;
    const timestamp = position.timestamp;

    // Check if stationary
    const wasStationary = this.isStationary;
    this.isStationary = this.checkStationary(latitude, longitude);

    // Calculate distance since last update
    let distanceSinceLastKm = 0;
    if (this.lastLocation) {
      distanceSinceLastKm = haversineDistance(
        this.lastLocation.lat,
        this.lastLocation.lng,
        latitude,
        longitude,
      );
    }

    // Skip update if stationary (unless it just changed)
    if (this.isStationary && wasStationary) {
      this.skippedUpdates++;
      return;
    }

    // Update last location
    this.lastLocation = {lat: latitude, lng: longitude, timestamp};

    const update: LocationUpdate = {
      latitude,
      longitude,
      accuracy,
      altitude,
      speed,
      heading,
      timestamp,
      isStationary: this.isStationary,
      distanceSinceLastKm,
    };

    // Use throttled update
    this.throttledUpdate?.(update);
  };

  /**
   * Handle position error
   */
  private handleError = (error: GeoError): void => {
    console.error(`[GPS:${this.tag}] Watch error:`, error);
    this.notifyError(error);
  };

  /**
   * Handle app state changes
   */
  private handleAppStateChange = (nextAppState: AppStateStatus): void => {
    const wasBackground = this.appState === 'background';
    this.appState = nextAppState;

    if (wasBackground && nextAppState === 'active') {
      console.log(`[GPS:${this.tag}] App active, resuming tracking`);
      // Restart watch with foreground config
      this.restartWatch();
    } else if (nextAppState === 'background' && this.isTracking) {
      console.log(`[GPS:${this.tag}] App background, slowing updates`);
      // Restart watch with background config
      this.restartWatch();
    }
  };

  /**
   * Restart the position watch with current config
   */
  private restartWatch(): void {
    this.stopWatch();

    if (!this.isTracking) return;

    // Recreate throttled update with new interval
    this.throttledUpdate = throttle(
      (update: LocationUpdate) => {
        this.notifyCallbacks(update);
      },
      this.getCurrentInterval(),
    );

    const watchId = Geolocation.watchPosition(
      this.handlePosition,
      this.handleError,
      this.getGeoOptions(),
    );

    this.watchId = watchId;
  }

  /**
   * Stop the position watch
   */
  private stopWatch(): void {
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  // ============================
  // Public API
  // ============================

  /**
   * Start tracking location
   * @param callback Called on each location update
   * @param errorCallback Called on location errors
   */
  startTracking(callback: LocationCallback, errorCallback?: ErrorCallback): void {
    if (this.isTracking) {
      console.warn(`[GPS:${this.tag}] Already tracking, adding callback`);
      this.callbacks.add(callback);
      if (errorCallback) this.errorCallbacks.add(errorCallback);
      return;
    }

    this.isTracking = true;
    this.startTime = Date.now();
    this.callbacks.add(callback);
    if (errorCallback) this.errorCallbacks.add(errorCallback);

    // Monitor app state for background/foreground transitions
    this.appStateSubscription = AppState.addEventListener('change', this.handleAppStateChange);

    // Start watching position
    this.restartWatch();

    console.log(`[GPS:${this.tag}] Tracking started (mode: ${this.config.powerMode})`);
  }

  /**
   * Stop tracking and cleanup
   */
  stopTracking(): void {
    if (!this.isTracking) return;

    this.isTracking = false;
    this.stopWatch();

    // Clear timers
    if (this.stationaryTimer) {
      clearTimeout(this.stationaryTimer);
      this.stationaryTimer = null;
    }

    // Remove app state listener
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }

    // Log stats
    const duration = (Date.now() - this.startTime) / 1000;
    const efficiency = this.totalUpdates > 0
      ? Math.round((this.skippedUpdates / (this.totalUpdates + this.skippedUpdates)) * 100)
      : 0;
    console.log(
      `[GPS:${this.tag}] Tracking stopped. Duration: ${duration}s, ` +
      `Updates: ${this.totalUpdates}, Skipped: ${this.skippedUpdates} (${efficiency}% saved)`,
    );
  }

  /**
   * Add an additional callback (for multi-consumer scenarios)
   */
  addCallback(callback: LocationCallback): void {
    this.callbacks.add(callback);
  }

  /**
   * Remove a callback
   */
  removeCallback(callback: LocationCallback): void {
    this.callbacks.delete(callback);

    // Stop tracking if no more consumers
    if (this.callbacks.size === 0) {
      this.stopTracking();
    }
  }

  /**
   * Add error callback
   */
  addErrorCallback(callback: ErrorCallback): void {
    this.errorCallbacks.add(callback);
  }

  /**
   * Remove error callback
   */
  removeErrorCallback(callback: ErrorCallback): void {
    this.errorCallbacks.delete(callback);
  }

  /**
   * Get current tracking stats
   */
  getStats(): {
    isTracking: boolean;
    totalUpdates: number;
    skippedUpdates: number;
    isStationary: boolean;
    appState: AppStateStatus;
    efficiency: number;
    duration: number;
  } {
    return {
      isTracking: this.isTracking,
      totalUpdates: this.totalUpdates,
      skippedUpdates: this.skippedUpdates,
      isStationary: this.isStationary,
      appState: this.appState,
      efficiency: this.totalUpdates > 0
        ? Math.round((this.skippedUpdates / (this.totalUpdates + this.skippedUpdates)) * 100)
        : 0,
      duration: this.isTracking ? (Date.now() - this.startTime) / 1000 : 0,
    };
  }

  /**
   * Change power mode dynamically
   */
  setPowerMode(mode: 'high' | 'balanced' | 'low'): void {
    const newConfig = POWER_MODE_CONFIGS[mode];
    if (newConfig) {
      this.config = {
        ...this.config,
        ...newConfig,
        powerMode: mode,
      };
      console.log(`[GPS:${this.tag}] Power mode changed to ${mode}`);

      // Restart with new config
      if (this.isTracking) {
        this.restartWatch();
      }
    }
  }

  /**
   * Check if currently tracking
   */
  get tracking(): boolean {
    return this.isTracking;
  }

  /**
   * Cleanup (alias for stopTracking)
   */
  dispose(): void {
    this.stopTracking();
    this.callbacks.clear();
    this.errorCallbacks.clear();
  }
}

// ============================
// Singleton Factory
// ============================

const activeTrackers = new Map<string, GPSOptimizer>();

/**
 * Get or create a GPS tracker for a given tag
 * Ensures only one tracker per booking/session
 */
export const getGPSTracker = (tag: string, config?: Partial<GPSConfig>): GPSOptimizer => {
  if (activeTrackers.has(tag)) {
    return activeTrackers.get(tag)!;
  }

  const tracker = new GPSOptimizer(tag, config);
  activeTrackers.set(tag, tracker);
  return tracker;
};

/**
 * Dispose a GPS tracker by tag
 */
export const disposeGPSTracker = (tag: string): void => {
  const tracker = activeTrackers.get(tag);
  if (tracker) {
    tracker.dispose();
    activeTrackers.delete(tag);
  }
};

/**
 * Dispose all active GPS trackers
 * Call on logout or app termination
 */
export const disposeAllGPSTrackers = (): void => {
  activeTrackers.forEach((tracker, tag) => {
    console.log(`[GPS] Disposing tracker: ${tag}`);
    tracker.dispose();
  });
  activeTrackers.clear();
};

/**
 * Get count of active trackers
 */
export const getActiveTrackerCount = (): number => {
  return activeTrackers.size;
};

// ============================
// Hook-friendly wrapper
// ============================

/**
 * Simple hook-style function to create a one-off GPS tracker
 * Auto-disposes when component unmounts (call cleanup)
 */
export const createDisposableTracker = (
  tag: string,
  config?: Partial<GPSConfig>,
): {
  tracker: GPSOptimizer;
  cleanup: () => void;
} => {
  const tracker = new GPSOptimizer(tag, config);

  return {
    tracker,
    cleanup: () => {
      tracker.dispose();
    },
  };
};

export default GPSOptimizer;
