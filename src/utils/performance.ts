/**
 * WorkersCorner - Performance Utilities
 * Debounce, throttle, interaction manager helpers
 * Sprint 6: Performance optimization toolkit
 */

import {InteractionManager, InteractionManagerStatic} from 'react-native';

/**
 * Schedule a task to run after all interactions/animations complete
 * Use for non-urgent work that shouldn't block the UI thread
 */
export const runAfterInteractions = (task: () => void): void => {
  InteractionManager.runAfterInteractions(task);
};

/**
 * Schedule a task with a minimum delay, running after interactions
 * Useful for analytics logging, non-critical data fetching
 */
export const runAfterInteractionsWithDelay = (
  task: () => void,
  delayMs = 0,
): void => {
  InteractionManager.runAfterInteractions(() => {
    if (delayMs > 0) {
      setTimeout(task, delayMs);
    } else {
      task();
    }
  });
};

/**
 * Create a cancelable interaction task
 * Returns a cleanup function to cancel if component unmounts
 */
export const createCancelableInteractionTask = (
  task: () => void,
): {start: () => void; cancel: () => void} => {
  let interactionHandle: ReturnType<InteractionManagerStatic['runAfterInteractions']> | null = null;

  return {
    start: () => {
      interactionHandle = InteractionManager.runAfterInteractions(task);
    },
    cancel: () => {
      if (interactionHandle) {
        interactionHandle.cancel();
        interactionHandle = null;
      }
    },
  };
};

// ============================
// Debounce & Throttle
// ============================

/**
 * Debounce: delay execution until after wait ms of inactivity
 * Perfect for search inputs, resize handlers
 * @example debounce((text) => fetchResults(text), 300)
 */
export const debounce = <T extends (...args: any[]) => void>(
  func: T,
  wait: number,
  immediate = false,
): T & {cancel: () => void} => {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let latestArgs: any[] | null = null;

  const debounced = ((...args: any[]) => {
    latestArgs = args;

    const callNow = immediate && !timeout;

    if (timeout) {
      clearTimeout(timeout);
    }

    timeout = setTimeout(() => {
      timeout = null;
      if (!immediate && latestArgs) {
        func(...latestArgs);
      }
      latestArgs = null;
    }, wait);

    if (callNow) {
      func(...args);
    }
  }) as T & {cancel: () => void};

  debounced.cancel = () => {
    if (timeout) {
      clearTimeout(timeout);
      timeout = null;
    }
    latestArgs = null;
  };

  return debounced;
};

/**
 * Throttle: limit execution to once per limit ms
 * Perfect for scroll handlers, GPS updates
 * @example throttle((pos) => updateLocation(pos), 30000)
 */
export const throttle = <T extends (...args: any[]) => void>(
  func: T,
  limit: number,
  trailing = true,
): T & {cancel: () => void} => {
  let inThrottle = false;
  let pendingArgs: any[] | null = null;
  let pendingTimeout: ReturnType<typeof setTimeout> | null = null;

  const throttled = ((...args: any[]) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
        if (trailing && pendingArgs) {
          func(...pendingArgs);
          pendingArgs = null;
        }
      }, limit);
    } else if (trailing) {
      pendingArgs = args;
    }
  }) as T & {cancel: () => void};

  throttled.cancel = () => {
    inThrottle = false;
    pendingArgs = null;
    if (pendingTimeout) {
      clearTimeout(pendingTimeout);
      pendingTimeout = null;
    }
  };

  return throttled;
};

/**
 * Combined debounce + throttle for optimal UX
 * Executes immediately, then throttles subsequent calls,
 * with a final debounced call after activity stops
 * Perfect for real-time search
 */
export const throttleDebounce = <T extends (...args: any[]) => void>(
  func: T,
  throttleMs: number,
  debounceMs: number,
): T & {cancel: () => void} => {
  let throttleTimer: ReturnType<typeof setTimeout> | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let lastCallTime = 0;

  const combined = ((...args: any[]) => {
    const now = Date.now();

    // Clear any pending debounce
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    // Execute if outside throttle window
    if (now - lastCallTime >= throttleMs) {
      lastCallTime = now;
      func(...args);
    }

    // Always schedule a debounced call for final update
    debounceTimer = setTimeout(() => {
      lastCallTime = Date.now();
      func(...args);
    }, debounceMs);
  }) as T & {cancel: () => void};

  combined.cancel = () => {
    if (throttleTimer) {
      clearTimeout(throttleTimer);
      throttleTimer = null;
    }
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  };

  return combined;
};

// ============================
// Performance Measurement
// ============================

/**
 * Measure render performance of a component
 * Use with React DevTools Profiler or console timing
 */
export const measurePerformance = <T extends (...args: any[]) => any>(
  fn: T,
  label: string,
): T => {
  return ((...args: any[]) => {
    const start = performance.now();
    const result = fn(...args);
    const end = performance.now();
    console.log(`[Performance] ${label}: ${(end - start).toFixed(2)}ms`);
    return result;
  }) as T;
};

/**
 * Async performance measurement
 */
export const measureAsyncPerformance = <T extends (...args: any[]) => Promise<any>>(
  fn: T,
  label: string,
): T => {
  return (async (...args: any[]) => {
    const start = performance.now();
    const result = await fn(...args);
    const end = performance.now();
    console.log(`[Performance] ${label}: ${(end - start).toFixed(2)}ms`);
    return result;
  }) as T;
};

// ============================
// Memory Optimization
// ============================

/**
 * Create a WeakRef cache for large objects
 * Automatically clears when objects are garbage collected
 */
export const createWeakCache = <K extends object, V>() => {
  const cache = new WeakMap<K, V>();

  return {
    get: (key: K): V | undefined => cache.get(key),
    set: (key: K, value: V): void => {
      cache.set(key, value);
    },
    has: (key: K): boolean => cache.has(key),
    delete: (key: K): boolean => cache.delete(key),
    clear: (): void => {
      // WeakMap can't be fully cleared, but we can create a new one
      // This is a limitation - use Map for clearable caches
    },
  };
};

/**
 * LRU Cache for image URLs, API responses, etc.
 * Fixed size, evicts least recently used items
 */
export class LRUCache<K, V> {
  private cache: Map<K, V>;
  private maxSize: number;

  constructor(maxSize: number) {
    this.cache = new Map();
    this.maxSize = maxSize;
  }

  get(key: K): V | undefined {
    const value = this.cache.get(key);
    if (value !== undefined) {
      // Move to end (most recently used)
      this.cache.delete(key);
      this.cache.set(key, value);
    }
    return value;
  }

  set(key: K, value: V): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // Evict least recently used (first item)
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }

  has(key: K): boolean {
    return this.cache.has(key);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}

// Global image URL cache - prevents duplicate network requests
export const imageCache = new LRUCache<string, string>(100);

// ============================
// Render Optimization Helpers
// ============================

/**
 * Create a stable callback reference that only updates
 * when dependencies change (useful with React.memo children)
 */
export const createStableCallback = <T extends (...args: any[]) => any>(
  callback: T,
): T => {
  const ref = {current: callback};
  ref.current = callback;
  return ((...args: any[]) => ref.current(...args)) as T;
};

/**
 * Batch multiple rapid state updates into a single update
 * Useful for high-frequency events like scroll/location
 */
export const createBatchedUpdates = <T>(
  updater: (update: T) => void,
  batchMs = 100,
): {push: (update: T) => void; flush: () => void} => {
  let queue: T[] = [];
  let timeout: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    if (queue.length > 0) {
      // Send the latest update only
      updater(queue[queue.length - 1]);
      queue = [];
    }
    if (timeout) {
      clearTimeout(timeout);
      timeout = null;
    }
  };

  const push = (update: T) => {
    queue.push(update);
    if (!timeout) {
      timeout = setTimeout(flush, batchMs);
    }
  };

  return {push, flush};
};

// ============================
// Preloading & Prefetching
// ============================

/**
 * Prefetch critical data on app launch
 * Call from App.tsx after login check
 */
export const prefetchCriticalData = async (): Promise<void> => {
  const startTime = performance.now();

  // These run in parallel and are non-blocking
  const tasks = [
    // Preload user profile
    runAfterInteractionsWithDelay(() => {
      // useStore.getState().fetchUserProfile();
    }, 500),

    // Preload taxonomy data
    runAfterInteractionsWithDelay(() => {
      // taxonomyApi.getClassifications();
    }, 1000),
  ];

  const endTime = performance.now();
  console.log(
    `[Performance] Prefetch scheduled in ${(endTime - startTime).toFixed(2)}ms`,
  );
};

/**
 * Mark a task as low priority - it won't block the UI
 * Good for analytics, logging, non-essential background work
 */
export const lowPriorityTask = (task: () => void): void => {
  if (typeof requestIdleCallback !== 'undefined') {
    requestIdleCallback(() => {
      task();
    });
  } else {
    setTimeout(task, 1);
  }
};

// ============================
// Performance Constants
// ============================

export const PERFORMANCE_TARGETS = {
  /** Map should be interactive within 2 seconds */
  MAP_LOAD_TIME_MS: 2000,
  /** Search results should appear within 1 second */
  SEARCH_RESPONSE_TIME_MS: 1000,
  /** Chat messages should send/receive within 100ms */
  CHAT_RESPONSE_TIME_MS: 100,
  /** Screen transition should be smooth (60fps = ~16ms per frame) */
  FRAME_TIME_MS: 16,
  /** Image should load within 500ms on fast connection */
  IMAGE_LOAD_TIME_MS: 500,
  /** List scroll should maintain 60fps */
  SCROLL_FPS: 60,
  /** API timeout for critical paths */
  API_TIMEOUT_MS: 10000,
  /** API timeout for non-critical paths */
  API_TIMEOUT_LONG_MS: 30000,
} as const;

export default {
  runAfterInteractions,
  debounce,
  throttle,
  throttleDebounce,
  measurePerformance,
  LRUCache,
  PERFORMANCE_TARGETS,
};
