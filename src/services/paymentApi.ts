/**
 * WorkersCorner - Payment API Service
 * Stripe PaymentSheet intents, payment confirmation, debt settlement, earnings
 */

import api from './api';
import {
  ApiResponse,
  EarningsSummary,
  EarningRecord,
  PaginatedResponse,
} from '@types';

export interface PaymentIntentResponse {
  clientSecret: string;
  publishableKey: string;
  ephemeralKey?: string;
  customerId?: string;
}

export interface PaymentConfirmInput {
  bookingId: string;
  paymentIntentId: string;
}

export interface DebtSettlementInput {
  paymentMethodId: string;
  amount: number;
}

export interface DebtBalanceResponse {
  outstandingBalance: number;
  breakdown: {
    cancellationFees: number;
    unpaidCompletedTasks: number;
    otherCharges: number;
  };
  canCreateBooking: boolean;
}

export interface CancellationFeeInfo {
  feeAmount: number;
  feePercentage: number;
  minutesRemaining: number;
  inFeeWindow: boolean;
  reasonRequired: boolean;
}

const paymentApi = {
  /**
   * Create a PaymentIntent for a booking
   * Returns client_secret for Stripe PaymentSheet
   */
  async createPaymentIntent(bookingId: string): Promise<PaymentIntentResponse> {
    const response = await api.post<ApiResponse<PaymentIntentResponse>>(
      '/payments/intent',
      {bookingId},
    );
    return response.data.data;
  },

  /**
   * Confirm payment after successful PaymentSheet completion
   */
  async confirmPayment(
    bookingId: string,
    paymentIntentId: string,
  ): Promise<{success: boolean; bookingStatus: string}> {
    const response = await api.post<
      ApiResponse<{success: boolean; bookingStatus: string}>
    >('/payments/confirm', {
      bookingId,
      paymentIntentId,
    });
    return response.data.data;
  },

  /**
   * Settle outstanding debt/cancellation fees
   */
  async settleDebt(
    paymentMethodId: string,
    amount: number,
  ): Promise<{success: boolean; remainingBalance: number}> {
    const response = await api.post<
      ApiResponse<{success: boolean; remainingBalance: number}>
    >('/payments/settle-debt', {
      paymentMethodId,
      amount,
    });
    return response.data.data;
  },

  /**
   * Get outstanding debt balance for current user
   */
  async getDebtBalance(): Promise<DebtBalanceResponse> {
    const response = await api.get<ApiResponse<DebtBalanceResponse>>(
      '/payments/debt-balance',
    );
    return response.data.data;
  },

  /**
   * Get cancellation fee info for a booking
   */
  async getCancellationFeeInfo(bookingId: string): Promise<CancellationFeeInfo> {
    const response = await api.get<ApiResponse<CancellationFeeInfo>>(
      `/bookings/${bookingId}/cancellation-fee`,
    );
    return response.data.data;
  },

  /**
   * Get earnings summary for talent/worker
   */
  async getEarningsSummary(timeframe: 'today' | 'week' | 'month' | 'all' = 'all'): Promise<EarningsSummary> {
    const response = await api.get<ApiResponse<EarningsSummary>>(
      '/payments/earnings/summary',
      {
        params: {timeframe},
      },
    );
    return response.data.data;
  },

  /**
   * Get earnings records (paginated)
   */
  async getEarnings(
    page = 1,
    limit = 20,
    timeframe?: string,
  ): Promise<PaginatedResponse<EarningRecord>> {
    const response = await api.get<
      ApiResponse<PaginatedResponse<EarningRecord>>
    >('/payments/earnings', {
      params: {page, limit, timeframe},
    });
    return response.data.data;
  },

  /**
   * Get payment history for current user
   */
  async getPaymentHistory(
    page = 1,
    limit = 20,
  ): Promise<
    PaginatedResponse<{
      id: string;
      amount: number;
      type: 'BOOKING' | 'DEBT_SETTLEMENT' | 'REFUND';
      status: string;
      description: string;
      createdAt: string;
    }>
  > {
    const response = await api.get<
      ApiResponse<
        PaginatedResponse<{
          id: string;
          amount: number;
          type: 'BOOKING' | 'DEBT_SETTLEMENT' | 'REFUND';
          status: string;
          description: string;
          createdAt: string;
        }>
      >
    >('/payments/history', {
      params: {page, limit},
    });
    return response.data.data;
  },
};

export default paymentApi;
