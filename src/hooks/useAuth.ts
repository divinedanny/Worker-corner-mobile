/**
 * WorkersCorner - useAuth Hook
 * Authentication logic: login, register, logout, token verification
 */

import {useCallback, useEffect, useState} from 'react';
import {useStore} from '@stores/useStore';
import authApi, {parseJwt, isTokenExpired, getRoleFromToken} from '@services/authApi';
import {tokenManager} from '@services/api';
import {
  LoginInput,
  RegisterInput,
  UserRole,
  Classification,
} from '@types';
import {isIndividualForced} from '@constants/classifications';

interface UseAuthReturn {
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginInput) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  clearError: () => void;
}

export const useAuth = (): UseAuthReturn => {
  const setAuth = useStore(state => state.setAuth);
  const logoutStore = useStore(state => state.logout);
  const setCheckingAuth = useStore(state => state.setCheckingAuth);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  /**
   * Login with email and password
   */
  const login = useCallback(
    async (credentials: LoginInput) => {
      setIsLoading(true);
      setError(null);
      try {
        const {access_token, user} = await authApi.login(credentials);
        setAuth(access_token, user);
      } catch (err: any) {
        const message =
          err?.response?.data?.message ||
          err?.message ||
          'Login failed. Please try again.';
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [setAuth],
  );

  /**
   * Register a new user with dynamic role/classification logic
   */
  const register = useCallback(
    async (data: RegisterInput) => {
      setIsLoading(true);
      setError(null);
      try {
        // Enforce business rules on client side
        let finalRole = data.role;
        const isPrimary = data.classification === Classification.PRIMARY;

        // Rule 1: PRIMARY classification forces INDIVIDUAL role
        if (isPrimary) {
          finalRole = UserRole.INDIVIDUAL;
        }

        // Rule 2: SECONDARY/TERTIARY requires PROVIDER role
        if (!isPrimary && finalRole !== UserRole.PROVIDER) {
          throw new Error('Secondary and Tertiary classifications require Provider role');
        }

        const {access_token, user} = await authApi.register({
          ...data,
          role: finalRole,
        });
        setAuth(access_token, user);
      } catch (err: any) {
        const message =
          err?.response?.data?.message ||
          err?.message ||
          'Registration failed. Please try again.';
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [setAuth],
  );

  /**
   * Logout user
   */
  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authApi.logout();
    } catch {
      // Ignore logout errors
    } finally {
      logoutStore();
      setIsLoading(false);
    }
  }, [logoutStore]);

  /**
   * Check auth state on app launch
   */
  const checkAuth = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const token = await tokenManager.getToken();

      if (!token) {
        logoutStore();
        return;
      }

      // Check if token is expired
      if (isTokenExpired(token)) {
        logoutStore();
        return;
      }

      // Token valid, fetch user data
      const user = await authApi.getMe();
      setAuth(token, user);
    } catch {
      // Any error means we can't verify auth
      logoutStore();
    } finally {
      setCheckingAuth(false);
    }
  }, [setAuth, logoutStore, setCheckingAuth]);

  /**
   * Request password reset
   */
  const forgotPassword = useCallback(async (email: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await authApi.forgotPassword(email);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to send reset email. Please try again.';
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Listen for auth:logout events (triggered by API interceptor on 401)
  useEffect(() => {
    const handleLogoutEvent = () => {
      logoutStore();
    };

    // Cross-platform event listener
    if (typeof global !== 'undefined' && global.addEventListener) {
      global.addEventListener('auth:logout' as any, handleLogoutEvent as any);
    }

    return () => {
      if (typeof global !== 'undefined' && global.removeEventListener) {
        global.removeEventListener('auth:logout' as any, handleLogoutEvent as any);
      }
    };
  }, [logoutStore]);

  return {
    isLoading,
    error,
    login,
    register,
    logout,
    checkAuth,
    forgotPassword,
    clearError,
  };
};

export default useAuth;
