/**
 * WorkersCorner - Booking API Service
 * Booking CRUD, status updates, dual confirmation, movement tracking, cancellation
 */

import api from './api';
import {
  Booking,
  BookingInput,
  BookingFilters,
  ApiResponse,
  PaginatedResponse,
  ExtraCharge,
  GeoLocation,
} from '@types';

export interface CreateExtraChargeInput {
  bookingId: string;
  description: string;
  amount: number;
}

export interface BookingStatusUpdate {
  status?: string;
  movementStatus?: string;
  notes?: string;
}

export interface AcceptBookingResponse {
  booking: Booking;
  message: string;
}

export interface ConfirmWorkerInput {
  notes?: string;
  completionPhotos?: string[];
}

export interface ConfirmCustomerInput {
  rating: number;
  review?: string;
  tip?: number;
}

export interface MovementUpdateInput {
  status: 'ON_THE_MOVE' | 'ARRIVED';
  location?: GeoLocation;
}

export interface CreateBookingResponse {
  booking: Booking;
  requiresPayment: boolean;
  paymentIntent?: { clientSecret: string };
}

const bookingApi = {
  /**
   * Create a new booking
   * May return 403 OUTSTANDING_OBLIGATION if user has debt
   */
  async createBooking(data: BookingInput): Promise<CreateBookingResponse> {
    const response = await api.post<ApiResponse<CreateBookingResponse>>('/bookings', data);
    return response.data.data;
  },

  /**
   * Get all bookings for the authenticated user
   * Supports filtering by context (customer/worker/provider) and status
   */
  async getBookings(
    context?: 'customer' | 'worker' | 'provider',
    status?: string,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResponse<Booking>> {
    const response = await api.get<ApiResponse<PaginatedResponse<Booking>>>(
      '/bookings',
      {
        params: {
          context,
          status,
          page,
          limit,
        },
      },
    );
    return response.data.data;
  },

  /**
   * Get a single booking by ID
   */
  async getBookingDetail(id: string): Promise<Booking> {
    const response = await api.get<ApiResponse<Booking>>(`/bookings/${id}`);
    return response.data.data;
  },

  /**
   * Accept a booking (worker/provider)
   */
  async acceptBooking(id: string): Promise<Booking> {
    const response = await api.put<ApiResponse<Booking>>(`/bookings/${id}/accept`);
    return response.data.data;
  },

  /**
   * Reject a booking with optional reason
   */
  async rejectBooking(id: string, reason?: string): Promise<Booking> {
    const response = await api.put<ApiResponse<Booking>>(`/bookings/${id}/reject`, {
      reason,
    });
    return response.data.data;
  },

  /**
   * Update worker movement status (ON_THE_MOVE, ARRIVED)
   */
  async updateMovementStatus(
    id: string,
    input: MovementUpdateInput,
  ): Promise<Booking> {
    const response = await api.put<ApiResponse<Booking>>(
      `/bookings/${id}/movement`,
      input,
    );
    return response.data.data;
  },

  /**
   * Confirm job completion from worker side
   * Status: ARRIVED -> COMPLETED_WORKER
   */
  async confirmWorkerCompletion(
    id: string,
    input?: ConfirmWorkerInput,
  ): Promise<Booking> {
    const response = await api.post<ApiResponse<Booking>>(
      `/bookings/${id}/confirm-worker`,
      input || {},
    );
    return response.data.data;
  },

  /**
   * Confirm job completion from customer side
   * Status: COMPLETED_WORKER -> FINALIZED
   * Includes rating, review, and optional tip
   */
  async confirmCustomerCompletion(
    id: string,
    input: ConfirmCustomerInput,
  ): Promise<Booking> {
    const response = await api.post<ApiResponse<Booking>>(
      `/bookings/${id}/confirm-customer`,
      input,
    );
    return response.data.data;
  },

  /**
   * Cancel a booking (customer only, before payment)
   * Cancellation fee may apply if < 60 mins and worker ON_THE_MOVE
   */
  async cancelBooking(id: string, reason?: string): Promise<Booking> {
    const response = await api.post<ApiResponse<Booking>>(
      `/bookings/${id}/cancel`,
      {reason},
    );
    return response.data.data;
  },

  /**
   * Get cancellation fee info before cancelling
   */
  async getCancellationFeeInfo(id: string): Promise<{
    feeAmount: number;
    feePercentage: number;
    minutesRemaining: number;
    inFeeWindow: boolean;
    reasonRequired: boolean;
  }> {
    const response = await api.get<ApiResponse<{
      feeAmount: number;
      feePercentage: number;
      minutesRemaining: number;
      inFeeWindow: boolean;
      reasonRequired: boolean;
    }>>(`/bookings/${id}/cancellation-fee`);
    return response.data.data;
  },

  /**
   * Get booking payment intent (for Stripe PaymentSheet)
   */
  async getPaymentIntent(id: string): Promise<{clientSecret: string}> {
    const response = await api.post<
      ApiResponse<{clientSecret: string}>
    >(`/bookings/${id}/payment-intent`);
    return response.data.data;
  },

  /**
   * Add extra charges to a booking (worker only, for SECONDARY/TERTIARY)
   */
  async addExtraCharge(data: CreateExtraChargeInput): Promise<ExtraCharge> {
    const response = await api.post<ApiResponse<ExtraCharge>>(
      `/bookings/${data.bookingId}/extra-charges`,
      {
        description: data.description,
        amount: data.amount,
      },
    );
    return response.data.data;
  },

  /**
   * Approve or reject extra charges (customer only)
   */
  async respondExtraCharge(
    bookingId: string,
    chargeId: string,
    approved: boolean,
  ): Promise<ExtraCharge> {
    const response = await api.patch<ApiResponse<ExtraCharge>>(
      `/bookings/${bookingId}/extra-charges/${chargeId}`,
      {approved},
    );
    return response.data.data;
  },

  /**
   * Get customer booking history
   */
  async getCustomerBookings(
    status?: string,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResponse<Booking>> {
    return this.getBookings('customer', status, page, limit);
  },

  /**
   * Get worker booking history
   */
  async getWorkerBookings(
    status?: string,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResponse<Booking>> {
    return this.getBookings('worker', status, page, limit);
  },

  /**
   * Get provider booking history (includes all provider's individuals)
   */
  async getProviderBookings(
    status?: string,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResponse<Booking>> {
    return this.getBookings('provider', status, page, limit);
  },

  /**
   * Update booking status (generic - use specific methods when possible)
   */
  async updateStatus(
    id: string,
    update: BookingStatusUpdate,
  ): Promise<Booking> {
    const response = await api.patch<ApiResponse<Booking>>(
      `/bookings/${id}/status`,
      update,
    );
    return response.data.data;
  },
};

export default bookingApi;
