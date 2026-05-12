/**
 * WorkersCorner - Screen Polish Utilities
 * Shared patterns for loading, empty, error states on all screens
 * Sprint 6: Ensures consistent UX across all screens
 */

import React, {useCallback, useState} from 'react';
import {RefreshControl, ScrollView, KeyboardAvoidingView, Platform} from 'react-native';
import {COLORS} from '@constants/colors';

// ============================
// Types
// ============================

export type ScreenState = 'loading' | 'empty' | 'error' | 'data';

export interface UseScreenStateOptions<T> {
  /** Initial data */
  initialData?: T;
  /** Whether to show loading on mount */
  loadOnMount?: boolean;
}

export interface UseScreenStateReturn<T> {
  /** Current screen state */
  screenState: ScreenState;
  /** Current data */
  data: T | null;
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  error: Error | null;
  /** Refreshing state */
  isRefreshing: boolean;
  /** Set data manually */
  setData: (data: T | null) => void;
  /** Set error manually */
  setError: (error: Error | null) => void;
  /** Set loading state */
  setLoading: (loading: boolean) => void;
  /** Execute data fetch with proper state management */
  execute: (fetchFn: () => Promise<T>) => Promise<void>;
  /** Refresh data (pull-to-refresh) */
  refresh: (fetchFn: () => Promise<T>) => Promise<void>;
  /** Reset all state */
  reset: () => void;
}

/**
 * Hook for managing screen state (loading, empty, error, data)
 *
 * @example
 * const {screenState, data, error, isRefreshing, execute, refresh} = useScreenState<Service[]>();
 *
 * useEffect(() => {
 *   execute(async () => {
 *     return await searchServices(query);
 *   });
 * }, [query]);
 */
export const useScreenState = <T>(
  options: UseScreenStateOptions<T> = {},
): UseScreenStateReturn<T> => {
  const {initialData = null, loadOnMount = false} = options;

  const [screenState, setScreenState] = useState<ScreenState>(
    loadOnMount ? 'loading' : initialData ? 'data' : 'empty',
  );
  const [data, setDataState] = useState<T | null>(initialData);
  const [error, setErrorState] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(loadOnMount);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const setData = useCallback((newData: T | null) => {
    setDataState(newData);
    setScreenState(newData ? 'data' : 'empty');
    setErrorState(null);
  }, []);

  const setError = useCallback((newError: Error | null) => {
    setErrorState(newError);
    setScreenState(newError ? 'error' : data ? 'data' : 'empty');
  }, [data]);

  const setLoading = useCallback((loading: boolean) => {
    setIsLoading(loading);
    if (loading) {
      setScreenState('loading');
    }
  }, []);

  const execute = useCallback(
    async (fetchFn: () => Promise<T>): Promise<void> => {
      setIsLoading(true);
      setScreenState('loading');
      setErrorState(null);

      try {
        const result = await fetchFn();
        setDataState(result);
        setScreenState(result ? 'data' : 'empty');
      } catch (err) {
        const errorObj = err instanceof Error ? err : new Error(String(err));
        setErrorState(errorObj);
        setScreenState('error');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [],
  );

  const refresh = useCallback(
    async (fetchFn: () => Promise<T>): Promise<void> => {
      setIsRefreshing(true);
      setErrorState(null);

      try {
        const result = await fetchFn();
        setDataState(result);
        setScreenState(result ? 'data' : 'empty');
      } catch (err) {
        const errorObj = err instanceof Error ? err : new Error(String(err));
        setErrorState(errorObj);
        // Don't switch to error state on refresh, keep existing data
        if (!data) {
          setScreenState('error');
        }
      } finally {
        setIsRefreshing(false);
      }
    },
    [data],
  );

  const reset = useCallback(() => {
    setDataState(initialData);
    setErrorState(null);
    setIsLoading(false);
    setIsRefreshing(false);
    setScreenState(initialData ? 'data' : 'empty');
  }, [initialData]);

  return {
    screenState,
    data,
    isLoading,
    error,
    isRefreshing,
    setData,
    setError,
    setLoading,
    execute,
    refresh,
    reset,
  };
};

// ============================
// Keyboard Avoiding Wrapper
// ============================

/**
 * KeyboardAvoidingView wrapper that works correctly on both platforms
 * Use on all form screens
 */
export const KeyboardSafeView: React.FC<{
  children: React.ReactNode;
  style?: any;
}> = ({children, style}) => {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[{flex: 1}, style]}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}>
      {children}
    </KeyboardAvoidingView>
  );
};

// ============================
// Pull-to-Refresh Helper
// ============================

/**
 * Create a standardized RefreshControl
 */
export const createRefreshControl = (
  refreshing: boolean,
  onRefresh: () => void,
): React.ReactElement => (
  <RefreshControl
    refreshing={refreshing}
    onRefresh={onRefresh}
    tintColor={COLORS.primary}
    colors={[COLORS.primary]}
    progressBackgroundColor={COLORS.background}
  />
);

// ============================
// Scroll-to-Top Helper
// ============================

/**
 * Hook to handle scroll-to-top on tab reselection
 * Use with FlashList's scrollToTopOnTabPress or manually
 */
export const useScrollToTop = (
  scrollRef: React.RefObject<any>,
): {onTabPress: () => void} => {
  const onTabPress = useCallback(() => {
    if (scrollRef.current?.scrollToOffset) {
      scrollRef.current.scrollToOffset({offset: 0, animated: true});
    } else if (scrollRef.current?.scrollTo) {
      scrollRef.current.scrollTo({y: 0, animated: true});
    }
  }, [scrollRef]);

  return {onTabPress};
};

// ============================
// Form Validation Patterns
// ============================

/**
 * Common validation rules for form fields
 */
export const validationRules = {
  required: (value: string): string | null => {
    if (!value || value.trim().length === 0) {
      return 'This field is required';
    }
    return null;
  },
  email: (value: string): string | null => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return 'Please enter a valid email address';
    }
    return null;
  },
  phone: (value: string): string | null => {
    const phoneRegex = /^\+?[\d\s-]{8,}$/;
    if (!phoneRegex.test(value)) {
      return 'Please enter a valid phone number';
    }
    return null;
  },
  minLength: (min: number) => (value: string): string | null => {
    if (value.length < min) {
      return `Must be at least ${min} characters`;
    }
    return null;
  },
  maxLength: (max: number) => (value: string): string | null => {
    if (value.length > max) {
      return `Must be no more than ${max} characters`;
    }
    return null;
  },
  password: (value: string): string | null => {
    if (value.length < 8) {
      return 'Password must be at least 8 characters';
    }
    if (!/[A-Z]/.test(value)) {
      return 'Password must contain an uppercase letter';
    }
    if (!/[a-z]/.test(value)) {
      return 'Password must contain a lowercase letter';
    }
    if (!/[0-9]/.test(value)) {
      return 'Password must contain a number';
    }
    return null;
  },
  match: (otherValue: string, fieldName: string) => (value: string): string | null => {
    if (value !== otherValue) {
      return `Must match ${fieldName}`;
    }
    return null;
  },
};

/**
 * Run multiple validators and return first error
 */
export const validate = (
  value: string,
  ...validators: ((v: string) => string | null)[]
): string | null => {
  for (const validator of validators) {
    const error = validator(value);
    if (error) return error;
  }
  return null;
};

// ============================
// Export
// ============================

export default {
  useScreenState,
  KeyboardSafeView,
  createRefreshControl,
  useScrollToTop,
  validationRules,
  validate,
};
