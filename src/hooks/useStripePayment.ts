/**
 * WorkersCorner - useStripePayment Hook
 * Handles PaymentSheet initialization, presentation, and result handling
 * for both booking payments and debt settlement
 */

import {useState, useCallback} from 'react';
import {useStripe, PaymentSheetError, PaymentSheet} from '@stripe/stripe-react-native';
import paymentApi from '@services/paymentApi';
import bookingApi from '@services/bookingApi';

export type PaymentFlowType = 'booking' | 'debt';

export interface PaymentResult {
  success: boolean;
  paymentIntentId?: string;
  error?: string;
  errorCode?: string;
}

export interface UseStripePaymentReturn {
  loading: boolean;
  presenting: boolean;
  result: PaymentResult | null;
  initializePayment: (bookingId: string) => Promise<PaymentResult>;
  settleDebt: (amount: number) => Promise<PaymentResult>;
  presentPaymentSheet: () => Promise<PaymentResult>;
  reset: () => void;
}

export function useStripePayment(): UseStripePaymentReturn {
  const {initPaymentSheet, presentPaymentSheet} = useStripe();
  const [loading, setLoading] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [paymentIntentClientSecret, setPaymentIntentClientSecret] = useState<string | null>(null);
  const [currentBookingId, setCurrentBookingId] = useState<string | null>(null);
  const [flowType, setFlowType] = useState<PaymentFlowType>('booking');
  const [result, setResult] = useState<PaymentResult | null>(null);

  /**
   * Initialize PaymentSheet for a booking payment
   */
  const initializePayment = useCallback(
    async (bookingId: string): Promise<PaymentResult> => {
      setLoading(true);
      setFlowType('booking');
      setCurrentBookingId(bookingId);
      setResult(null);

      try {
        // 1. Fetch PaymentIntent from backend
        const {clientSecret, publishableKey, ephemeralKey, customerId} =
          await paymentApi.createPaymentIntent(bookingId);

        setPaymentIntentClientSecret(clientSecret);

        // 2. Initialize PaymentSheet
        const {error: initError} = await initPaymentSheet({
          paymentIntentClientSecret: clientSecret,
          merchantDisplayName: 'WorkersCorner',
          customerId: customerId || undefined,
          customerEphemeralKeySecret: ephemeralKey || undefined,
          style: 'automatic',
          allowsDelayedPaymentMethods: false,
          defaultBillingDetails: {
            name: 'WorkersCorner Customer',
          },
        });

        if (initError) {
          const errorResult: PaymentResult = {
            success: false,
            error: initError.message,
            errorCode: initError.code,
          };
          setResult(errorResult);
          return errorResult;
        }

        setLoading(false);
        return {success: true};
      } catch (err: any) {
        const errorResult: PaymentResult = {
          success: false,
          error: err.message || 'Failed to initialize payment',
          errorCode: err.code || 'INIT_ERROR',
        };
        setResult(errorResult);
        setLoading(false);
        return errorResult;
      }
    },
    [initPaymentSheet],
  );

  /**
   * Initialize PaymentSheet for debt settlement
   */
  const settleDebt = useCallback(
    async (amount: number): Promise<PaymentResult> => {
      setLoading(true);
      setFlowType('debt');
      setResult(null);

      try {
        // 1. Fetch PaymentIntent for debt settlement
        const {clientSecret, publishableKey, ephemeralKey, customerId} =
          await paymentApi.createPaymentIntent('debt');

        setPaymentIntentClientSecret(clientSecret);

        // 2. Initialize PaymentSheet
        const {error: initError} = await initPaymentSheet({
          paymentIntentClientSecret: clientSecret,
          merchantDisplayName: 'WorkersCorner - Debt Settlement',
          customerId: customerId || undefined,
          customerEphemeralKeySecret: ephemeralKey || undefined,
          style: 'automatic',
          allowsDelayedPaymentMethods: false,
          primaryButtonLabel: 'Pay Balance',
        });

        if (initError) {
          const errorResult: PaymentResult = {
            success: false,
            error: initError.message,
            errorCode: initError.code,
          };
          setResult(errorResult);
          return errorResult;
        }

        setLoading(false);
        return {success: true};
      } catch (err: any) {
        const errorResult: PaymentResult = {
          success: false,
          error: err.message || 'Failed to initialize debt settlement',
          errorCode: err.code || 'INIT_ERROR',
        };
        setResult(errorResult);
        setLoading(false);
        return errorResult;
      }
    },
    [initPaymentSheet],
  );

  /**
   * Present the PaymentSheet UI
   */
  const presentPaymentSheet = useCallback(async (): Promise<PaymentResult> => {
    if (!paymentIntentClientSecret) {
      const error: PaymentResult = {
        success: false,
        error: 'Payment not initialized. Call initializePayment first.',
        errorCode: 'NOT_INITIALIZED',
      };
      setResult(error);
      return error;
    }

    setPresenting(true);

    try {
      const {error: sheetError, paymentOption} = await presentPaymentSheet();

      if (sheetError) {
        let result: PaymentResult;

        if (sheetError.code === PaymentSheetError.Canceled) {
          result = {
            success: false,
            error: 'Payment was cancelled',
            errorCode: 'CANCELLED',
          };
        } else {
          result = {
            success: false,
            error: sheetError.message,
            errorCode: sheetError.code,
          };
        }

        setResult(result);
        setPresenting(false);
        return result;
      }

      // Payment successful
      const successResult: PaymentResult = {
        success: true,
        paymentIntentId: paymentIntentClientSecret.split('_secret_')[0],
      };

      // If this was a booking payment, confirm it with the backend
      if (flowType === 'booking' && currentBookingId && successResult.paymentIntentId) {
        try {
          await bookingApi.confirmPayment(
            currentBookingId,
            successResult.paymentIntentId,
          );
        } catch (confirmErr: any) {
          console.warn('[useStripePayment] Backend confirm error:', confirmErr);
          // Payment succeeded but backend confirm failed - still return success
          // Backend will reconcile via webhook
        }
      }

      setResult(successResult);
      setPresenting(false);
      return successResult;
    } catch (err: any) {
      const errorResult: PaymentResult = {
        success: false,
        error: err.message || 'Payment presentation failed',
        errorCode: err.code || 'PRESENT_ERROR',
      };
      setResult(errorResult);
      setPresenting(false);
      return errorResult;
    }
  }, [
    paymentIntentClientSecret,
    presentPaymentSheet,
    flowType,
    currentBookingId,
  ]);

  /**
   * Reset the hook state
   */
  const reset = useCallback(() => {
    setLoading(false);
    setPresenting(false);
    setPaymentIntentClientSecret(null);
    setCurrentBookingId(null);
    setFlowType('booking');
    setResult(null);
  }, []);

  return {
    loading,
    presenting,
    result,
    initializePayment,
    settleDebt,
    presentPaymentSheet,
    reset,
  };
}

export default useStripePayment;
