/**
 * WorkersCorner - User API Service
 * Profile completion, provider selection, relocation, notifications
 * All endpoints under /api/v1/
 */

import {apiHelpers} from './api';
import {ApiResponse, DocumentFile} from '@types';

// ============================
// Provider Types
// ============================
export interface AvailableProvider {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  classification: string;
  industries: string[];
  location: string;
  rating: number;
  reviewCount: number;
  distance?: number;
  isApproved: boolean;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  read: boolean;
  type: 'BOOKING' | 'PAYMENT' | 'VERIFICATION' | 'SYSTEM';
  createdAt: string;
}

// ============================
// Profile Completion
// ============================

/**
 * POST /users/profile/complete
 * Multipart form submission for profile completion
 * FormData fields: bio, address, phone, identityDocument, certifications[]
 */
export const completeProfile = async (
  formData: FormData,
): Promise<ApiResponse<{profileComplete: boolean; vettingStatus: string}>> => {
  const response = await apiHelpers.postForm(
    '/users/profile/complete',
    formData,
    {
      timeout: 60000, // 60s timeout for file uploads
      onUploadProgress: (progressEvent: any) => {
        const percentCompleted = progressEvent.total
          ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
          : 0;
        console.log(`[Upload] Profile completion: ${percentCompleted}%`);
      },
    },
  );
  return response.data;
};

/**
 * GET /users/me
 * Enhanced user data including documents
 */
export const getCurrentUser = async (): Promise<
  ApiResponse<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    role: string;
    classification?: string;
    vettingStatus?: string;
    providerId?: string;
    outstandingBalance?: number;
    profileComplete?: boolean;
    bio?: string;
    address?: string;
    avatar?: string;
    identityDocument?: DocumentFile;
    certifications?: DocumentFile[];
  }>
> => {
  const response = await apiHelpers.get('/users/me');
  return response.data;
};

// ============================
// Provider Selection
// ============================

/**
 * GET /providers/available
 * List all approved providers filtered by classification
 */
export const getAvailableProviders = async (): Promise<
  ApiResponse<AvailableProvider[]>
> => {
  const response = await apiHelpers.get('/providers/available');
  return response.data;
};

/**
 * POST /users/select-provider
 * Select a provider for an individual
 */
export const selectProvider = async (
  providerId: string,
): Promise<
  ApiResponse<{
    providerId: string;
    vettingStatus: string;
  }>
> => {
  const response = await apiHelpers.post('/users/select-provider', {
    providerId,
  });
  return response.data;
};

// ============================
// Relocation
// ============================

/**
 * POST /users/relocate
 * Request relocation to a different provider
 */
export const requestRelocation = async (data: {
  currentProviderId: string;
  newProviderId: string;
  reason: string;
}): Promise<ApiResponse<{relocationId: string; status: string}>> => {
  const response = await apiHelpers.post('/users/relocate', data);
  return response.data;
};

/**
 * GET /users/relocate/status
 * Check relocation request status
 */
export const getRelocationStatus = async (): Promise<
  ApiResponse<{
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'NONE';
    currentProviderId?: string;
    newProviderId?: string;
    reason?: string;
  }>
> => {
  const response = await apiHelpers.get('/users/relocate/status');
  return response.data;
};

// ============================
// Notifications
// ============================

/**
 * GET /notifications
 * Get user notifications
 */
export const getNotifications = async (params?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}): Promise<
  ApiResponse<{
    notifications: Notification[];
    unreadCount: number;
    total: number;
  }>
> => {
  const response = await apiHelpers.get('/notifications', {params});
  return response.data;
};

/**
 * PUT /notifications/:id/read
 * Mark a notification as read
 */
export const markNotificationRead = async (
  id: string,
): Promise<ApiResponse<{read: boolean}>> => {
  const response = await apiHelpers.put(`/notifications/${id}/read`, {});
  return response.data;
};

/**
 * PUT /notifications/read-all
 * Mark all notifications as read
 */
export const markAllNotificationsRead = async (): Promise<
  ApiResponse<{count: number}>
> => {
  const response = await apiHelpers.put('/notifications/read-all', {});
  return response.data;
};

// ============================
// Provider Actions (for provider users)
// ============================

/**
 * POST /providers/individuals/:id/approve
 * Approve an individual's profile
 */
export const approveIndividual = async (
  individualId: string,
): Promise<ApiResponse<{vettingStatus: string; approvedAt: string}>> => {
  const response = await apiHelpers.post(
    `/providers/individuals/${individualId}/approve`,
    {},
  );
  return response.data;
};

/**
 * POST /providers/individuals/:id/reject
 * Reject an individual's profile with reason
 */
export const rejectIndividual = async (
  individualId: string,
  reason: string,
): Promise<
  ApiResponse<{
    vettingStatus: string;
    rejectionReason: string;
    rejectedAt: string;
  }>
> => {
  const response = await apiHelpers.post(
    `/providers/individuals/${individualId}/reject`,
    {reason},
  );
  return response.data;
};

/**
 * GET /providers/individuals
 * Get all individuals managed by this provider
 */
export const getProviderIndividuals = async (params?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<
  ApiResponse<{
    individuals: AvailableProvider[];
    total: number;
    pendingCount: number;
  }>
> => {
  const response = await apiHelpers.get('/providers/individuals', {params});
  return response.data;
};

// ============================
// Payment / Debt
// ============================

/**
 * POST /payments/create-intent
 * Create a Stripe payment intent for debt settlement
 */
export const createPaymentIntent = async (data: {
  amount: number;
  currency?: string;
}): Promise<
  ApiResponse<{
    clientSecret: string;
    ephemeralKey?: string;
    customerId?: string;
  }>
> => {
  const response = await apiHelpers.post('/payments/create-intent', data);
  return response.data;
};

/**
 * POST /payments/confirm
 * Confirm a payment was successful
 */
export const confirmPayment = async (data: {
  paymentIntentId: string;
}): Promise<ApiResponse<{success: boolean; balance: number}>> => {
  const response = await apiHelpers.post('/payments/confirm', data);
  return response.data;
};
