/**
 * WorkersCorner - Auth API Service
 * Authentication-related API calls
 */

import api, {tokenManager} from './api';
import {
  LoginInput,
  LoginResponse,
  RegisterInput,
  ApiResponse,
  RefreshTokenResponse,
  User,
  JwtPayload,
} from '@types';

/**
 * Parse JWT token to extract payload without verification
 * (Verification happens server-side)
 */
export const parseJwt = (token: string): JwtPayload | null => {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    );
    return JSON.parse(jsonPayload) as JwtPayload;
  } catch {
    return null;
  }
};

/**
 * Check if token is expired
 */
export const isTokenExpired = (token: string): boolean => {
  const payload = parseJwt(token);
  if (!payload || !payload.exp) return true;
  // Add 60-second buffer
  return payload.exp * 1000 < Date.now() + 60000;
};

/**
 * Get user role from JWT
 */
export const getRoleFromToken = (token: string): string | null => {
  const payload = parseJwt(token);
  return payload?.role || null;
};

const authApi = {
  /**
   * Login user with email and password
   */
  async login(credentials: LoginInput): Promise<LoginResponse> {
    const response = await api.post<ApiResponse<LoginResponse>>(
      '/auth/login',
      credentials,
    );
    const {access_token, refresh_token, user} = response.data.data;
    await tokenManager.setToken(access_token, refresh_token);
    return {access_token, refresh_token, user};
  },

  /**
   * Register a new user
   */
  async register(data: RegisterInput): Promise<LoginResponse> {
    const response = await api.post<ApiResponse<LoginResponse>>(
      '/auth/register',
      data,
    );
    const {access_token, refresh_token, user} = response.data.data;
    await tokenManager.setToken(access_token, refresh_token);
    return {access_token, refresh_token, user};
  },

  /**
   * Logout user and clear tokens
   */
  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore server errors on logout
    } finally {
      await tokenManager.clearTokens();
    }
  },

  /**
   * Get current authenticated user
   */
  async getMe(): Promise<User> {
    const response = await api.get<ApiResponse<User>>('/auth/me');
    return response.data.data;
  },

  /**
   * Request password reset
   */
  async forgotPassword(email: string): Promise<void> {
    await api.post('/auth/forgot-password', {email});
  },

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await api.post('/auth/reset-password', {token, newPassword});
  },

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<RefreshTokenResponse> {
    const refreshToken = await tokenManager.getToken();
    const response = await api.post<ApiResponse<RefreshTokenResponse>>(
      '/auth/refresh',
      {refresh_token: refreshToken},
    );
    const {access_token, refresh_token} = response.data.data;
    await tokenManager.setToken(access_token, refresh_token);
    return {access_token, refresh_token};
  },

  /**
   * Verify email address
   */
  async verifyEmail(token: string): Promise<void> {
    await api.post('/auth/verify-email', {token});
  },

  /**
   * Resend verification email
   */
  async resendVerification(email: string): Promise<void> {
    await api.post('/auth/resend-verification', {email});
  },

  /**
   * Change password
   */
  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    await api.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
  },
};

export default authApi;
