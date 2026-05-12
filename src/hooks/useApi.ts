/**
 * WorkersCorner - useApi Hook
 * Wrapper for Axios calls with loading/error states
 */

import {useState, useCallback, useRef} from 'react';
import api from '@services/api';
import {AxiosError} from 'axios';

interface ApiState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
}

interface UseApiReturn<T> extends ApiState<T> {
  execute: (...args: any[]) => Promise<T | null>;
  reset: () => void;
}

type ApiFunction<T> = (...args: any[]) => Promise<T>;

/**
 * Generic API hook that manages loading/error states
 */
export function useApi<T>(
  apiFunction: ApiFunction<T>,
  immediate = false,
): UseApiReturn<T> {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    isLoading: immediate,
    error: null,
  });

  const isMounted = useRef(true);

  const execute = useCallback(
    async (...args: any[]): Promise<T | null> => {
      setState(prev => ({...prev, isLoading: true, error: null}));

      try {
        const result = await apiFunction(...args);
        if (isMounted.current) {
          setState({data: result, isLoading: false, error: null});
        }
        return result;
      } catch (err: any) {
        const errorMessage = extractErrorMessage(err);
        if (isMounted.current) {
          setState({data: null, isLoading: false, error: errorMessage});
        }
        return null;
      }
    },
    [apiFunction],
  );

  const reset = useCallback(() => {
    setState({data: null, isLoading: false, error: null});
  }, []);

  return {
    ...state,
    execute,
    reset,
  };
}

/**
 * Extract user-friendly error message from Axios error
 */
export const extractErrorMessage = (error: any): string => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.response?.data?.error) {
    return error.response.data.error;
  }
  if (error?.message) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unexpected error occurred. Please try again.';
};

/**
 * Extract validation errors from 422 response
 */
export const extractValidationErrors = (
  error: any,
): Record<string, string[]> | null => {
  if (error?.response?.status === 422 && error?.response?.data?.errors) {
    return error.response.data.errors;
  }
  return null;
};

/**
 * Hook for GET requests
 */
export function useGet<T>(
  url: string,
  params?: Record<string, any>,
  immediate = true,
): UseApiReturn<T> {
  const fetchFn = useCallback(
    () => api.get(url, {params}).then(res => res.data.data as T),
    [url, params],
  );
  return useApi<T>(fetchFn, immediate);
}

/**
 * Hook for POST requests
 */
export function usePost<T>(url: string): UseApiReturn<T> {
  const postFn = useCallback(
    (data?: any) => api.post(url, data).then(res => res.data.data as T),
    [url],
  );
  return useApi<T>(postFn, false);
}

/**
 * Hook for PUT requests
 */
export function usePut<T>(url: string): UseApiReturn<T> {
  const putFn = useCallback(
    (data?: any) => api.put(url, data).then(res => res.data.data as T),
    [url],
  );
  return useApi<T>(putFn, false);
}

export default useApi;
