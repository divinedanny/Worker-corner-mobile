/**
 * WorkersCorner - Axios API Client
 * Configured with interceptors for auth, token refresh, and error handling
 */

import axios, {
  AxiosInstance,
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {API_BASE_URL} from '@env';

// Token storage keys
const ACCESS_TOKEN_KEY = '@wc_access_token';
const REFRESH_TOKEN_KEY = '@wc_refresh_token';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL || 'https://api.workerscorner.co.zw/v1',
  timeout: 30000,
  headers: {
    Accept: 'application/json',
  },
});

// Flag to prevent multiple refresh attempts
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

// Subscribe to token refresh
const subscribeTokenRefresh = (callback: (token: string) => void) => {
  refreshSubscribers.push(callback);
};

// Notify all subscribers with new token
const onTokenRefreshed = (newToken: string) => {
  refreshSubscribers.forEach(callback => callback(newToken));
  refreshSubscribers = [];
};

// Request interceptor: Attach JWT, handle multipart
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // Let FormData set its own Content-Type with boundary
      // Don't override with application/json for file uploads
      if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
      } else if (!config.headers['Content-Type']) {
        config.headers['Content-Type'] = 'application/json';
      }
    } catch (error) {
      console.warn('[API] Error reading token from storage:', error);
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  },
);

// Response interceptor: Handle 401 and token refresh
api.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & {
      _retry?: boolean;
    };

    // If no config, just reject
    if (!originalRequest) {
      return Promise.reject(error);
    }

    // Handle 401 Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry) {
      // If already refreshing, queue the request
      if (isRefreshing) {
        return new Promise(resolve => {
          subscribeTokenRefresh(newToken => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
            }
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // Call refresh token endpoint
        const response = await axios.post(
          `${API_BASE_URL || 'https://api.workerscorner.co.zw/v1'}/auth/refresh`,
          {refresh_token: refreshToken},
        );

        const {access_token, refresh_token} = response.data.data;

        // Store new tokens
        await AsyncStorage.setItem(ACCESS_TOKEN_KEY, access_token);
        await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refresh_token);

        // Notify subscribers
        onTokenRefreshed(access_token);

        // Retry original request
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${access_token}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, clear everything and force re-auth
        await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY]);
        // Emit event for auth state reset (handled by useAuth hook)
        // We use a simple event pattern here
        if (typeof EventTarget !== 'undefined') {
          window?.dispatchEvent?.(new Event('auth:logout'));
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Handle network errors
    if (!error.response) {
      console.error('[API] Network error - no response:', error.message);
      return Promise.reject({
        message: 'Network error. Please check your connection.',
        code: 'NETWORK_ERROR',
      });
    }

    // Handle server errors (500+)
    if (error.response.status >= 500) {
      return Promise.reject({
        message: 'Server error. Please try again later.',
        code: 'SERVER_ERROR',
        status: error.response.status,
      });
    }

    // Handle 403 Forbidden
    if (error.response.status === 403) {
      return Promise.reject({
        message: 'You do not have permission to perform this action.',
        code: 'FORBIDDEN',
        status: 403,
      });
    }

    // Handle validation errors (422)
    if (error.response.status === 422) {
      const data = error.response.data as {errors?: Record<string, string[]>};
      return Promise.reject({
        message: 'Validation failed. Please check your input.',
        code: 'VALIDATION_ERROR',
        status: 422,
        errors: data?.errors,
      });
    }

    return Promise.reject(error);
  },
);

// Token management helpers
export const tokenManager = {
  async getToken(): Promise<string | null> {
    return AsyncStorage.getItem(ACCESS_TOKEN_KEY);
  },

  async setToken(accessToken: string, refreshToken: string): Promise<void> {
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },

  async clearTokens(): Promise<void> {
    await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY]);
  },

  async hasToken(): Promise<boolean> {
    const token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
    return !!token;
  },
};

// API helper methods
export const apiHelpers = {
  // GET request with type safety
  get<T>(url: string, config?: AxiosRequestConfig) {
    return api.get<T>(url, config);
  },

  // POST request with type safety
  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return api.post<T>(url, data, config);
  },

  // PUT request with type safety
  put<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return api.put<T>(url, data, config);
  },

  // PATCH request with type safety
  patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return api.patch<T>(url, data, config);
  },

  // DELETE request with type safety
  delete<T>(url: string, config?: AxiosRequestConfig) {
    return api.delete<T>(url, config);
  },

  // Multipart form data (for file uploads)
  // Auto-detects FormData and sets correct headers with boundary
  // Default 60s timeout for uploads, supports progress tracking
  postForm<T>(url: string, formData: FormData, config?: AxiosRequestConfig) {
    const isUpload = config?.onUploadProgress !== undefined;
    return api.post<T>(url, formData, {
      timeout: isUpload ? 60000 : 30000,
      ...config,
      headers: {
        ...config?.headers,
        // Let browser/axios set Content-Type with boundary for FormData
        ...(config?.headers?.['Content-Type']
          ? {'Content-Type': config.headers['Content-Type']}
          : {}),
      },
    });
  },
};

export default api;
