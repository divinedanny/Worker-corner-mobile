/**
 * WorkersCorner - StripePaymentSheet Component
 * Wraps the Stripe PaymentSheet with loading states and error handling
 */

import React, {useEffect} from 'react';
import {View, StyleSheet} from 'react-native';
import {useStripe} from '@stripe/stripe-react-native';
import Button from '@components/common/Button';
import LoadingSpinner from '@components/common/LoadingSpinner';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';

interface StripePaymentSheetProps {
  clientSecret: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: {message: string; code?: string}) => void;
  onCancel: () => void;
  buttonTitle?: string;
  loading?: boolean;
}

/**
 * StripePaymentSheet Component
 * 
 * Usage:
 * ```tsx
 * const {initializePayment, presentPaymentSheet, loading} = useStripePayment();
 * 
 * // In your screen:
 * <StripePaymentSheet
 *   clientSecret={clientSecret}
 *   onSuccess={(piId) => console.log('Paid!', piId)}
 *   onError={(err) => console.error(err)}
 *   onCancel={() => console.log('Cancelled')}
 *   loading={loading}
 * />
 * ```
 */
const StripePaymentSheet: React.FC<StripePaymentSheetProps> = ({
  clientSecret,
  onSuccess,
  onError,
  onCancel,
  buttonTitle = 'Pay Now',
  loading = false,
}) => {
  const {initPaymentSheet, presentPaymentSheet} = useStripe();
  const colors = Colors.light;
  const [initializing, setInitializing] = React.useState(true);
  const [initError, setInitError] = React.useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      if (!clientSecret) return;

      setInitializing(true);
      setInitError(null);

      try {
        const {error} = await initPaymentSheet({
          paymentIntentClientSecret: clientSecret,
          merchantDisplayName: 'WorkersCorner',
          style: 'automatic',
          allowsDelayedPaymentMethods: false,
        });

        if (cancelled) return;

        if (error) {
          setInitError(error.message);
          onError?.({message: error.message, code: error.code});
        }
      } catch (err: any) {
        if (cancelled) return;
        setInitError(err.message || 'Failed to initialize payment');
        onError?.({message: err.message || 'Failed to initialize payment'});
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [clientSecret, initPaymentSheet]);

  const handlePresent = async () => {
    const {error, paymentOption} = await presentPaymentSheet();

    if (error) {
      if (error.code === 'Canceled') {
        onCancel?.();
      } else {
        onError?.({message: error.message, code: error.code});
      }
      return;
    }

    // Payment successful - extract payment intent ID from client secret
    const paymentIntentId = clientSecret.split('_secret_')[0];
    onSuccess?.(paymentIntentId);
  };

  if (loading || initializing) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner message="Preparing secure payment..." />
      </View>
    );
  }

  if (initError) {
    return (
      <View style={styles.errorContainer}>
        <Button
          title="Retry Payment Setup"
          onPress={() => {
            setInitError(null);
            setInitializing(true);
          }}
          variant="secondary"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button
        title={buttonTitle}
        onPress={handlePresent}
        variant="primary"
        size="lg"
        leftIcon={
          <View style={styles.iconContainer}>
            {/* Lock icon placeholder */}
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  loadingContainer: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    padding: Spacing.md,
  },
  iconContainer: {
    marginRight: Spacing.xs,
  },
});

export default StripePaymentSheet;
