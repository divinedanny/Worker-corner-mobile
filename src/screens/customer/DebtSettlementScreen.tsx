/**
 * WorkersCorner - DebtSettlementScreen
 * Handles outstanding balance payment with Stripe PaymentSheet
 * Triggered when booking creation returns 403 OUTSTANDING_OBLIGATION
 * or when user taps "Settle Balance" from debt warning banner
 */

import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useNavigation} from '@react-navigation/native';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore, useOutstandingBalance} from '@stores/useStore';
import Button from '@components/common/Button';
import LoadingSpinner from '@components/common/LoadingSpinner';
import useStripePayment from '@hooks/useStripePayment';
import paymentApi from '@services/paymentApi';
import {formatCurrency} from '@utils/helpers';

interface BalanceBreakdown {
  cancellationFees: number;
  unpaidCompletedTasks: number;
  otherCharges: number;
}

const DebtSettlementScreen: React.FC = () => {
  const navigation = useNavigation();
  const colors = Colors.light;

  const outstandingBalance = useOutstandingBalance();
  const setOutstandingBalance = useStore(
    state => state.setOutstandingBalance,
  );

  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [breakdown, setBreakdown] = useState<BalanceBreakdown | null>(null);

  const {
    loading: stripeLoading,
    initializePayment,
    presentPaymentSheet,
    settleDebt,
    reset: resetStripe,
  } = useStripePayment();

  // Fetch balance breakdown on mount
  useEffect(() => {
    fetchBalance();
  }, []);

  const fetchBalance = async () => {
    setLoading(true);
    try {
      const debtInfo = await paymentApi.getDebtBalance();
      setBreakdown(debtInfo.breakdown);
      setOutstandingBalance(debtInfo.outstandingBalance);
    } catch (err: any) {
      Alert.alert(
        'Error',
        'Failed to load balance details. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = async () => {
    if (outstandingBalance <= 0) {
      Alert.alert('No Balance', 'You have no outstanding balance to settle.');
      return;
    }

    setPaying(true);

    try {
      // Initialize debt settlement payment
      const initResult = await settleDebt(outstandingBalance);

      if (!initResult.success) {
        Alert.alert(
          'Payment Error',
          initResult.error || 'Failed to initialize payment.',
        );
        setPaying(false);
        return;
      }

      // Present PaymentSheet
      const result = await presentPaymentSheet();

      if (result.success) {
        // Payment successful
        setOutstandingBalance(0);
        Alert.alert(
          'Payment Successful',
          `Your outstanding balance of ${formatCurrency(
            outstandingBalance,
          )} has been settled.`,
          [
            {
              text: 'Back to Booking',
              onPress: () => {
                navigation.goBack();
              },
            },
          ],
        );
      } else if (result.errorCode === 'CANCELLED') {
        // User cancelled - no error
      } else {
        Alert.alert(
          'Payment Failed',
          result.error || 'Payment could not be processed. Please try again.',
        );
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Payment failed. Please try again.');
    } finally {
      setPaying(false);
      resetStripe();
    }
  };

  const navigateToPaymentHistory = () => {
    navigation.navigate('PaymentHistory' as never);
  };

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          {backgroundColor: colors.background},
        ]}>
        <LoadingSpinner message="Loading balance details..." />
      </View>
    );
  }

  return (
    <View
      style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.surface}]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, {color: colors.textPrimary}]}>
          Settle Balance
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Warning Header */}
        <View
          style={[
            styles.warningCard,
            {backgroundColor: colors.errorLight},
          ]}>
          <View style={styles.warningIconCircle}>
            <Icon name="alert-circle" size={40} color={colors.error} />
          </View>
          <Text style={[styles.warningTitle, {color: colors.error}]}>
            Outstanding Balance
          </Text>
          <Text style={[styles.warningAmount, {color: colors.textPrimary}]}>
            {formatCurrency(outstandingBalance)}
          </Text>
          <Text
            style={[
              styles.warningDescription,
              {color: colors.textSecondary},
            ]}>
            This must be paid before creating a new booking. Unpaid
            cancellation fees or completed tasks may result in this balance.
          </Text>
        </View>

        {/* Balance Breakdown */}
        {breakdown && (
          <View
            style={[
              styles.card,
              {backgroundColor: colors.card},
              Shadows.md,
            ]}>
            <Text
              style={[styles.sectionTitle, {color: colors.textPrimary}]}>
              Balance Breakdown
            </Text>

            {breakdown.cancellationFees > 0 && (
              <View style={styles.breakdownRow}>
                <View style={styles.breakdownItem}>
                  <Icon
                    name="cancel"
                    size={18}
                    color={colors.error}
                    style={styles.breakdownIcon}
                  />
                  <View>
                    <Text
                      style={[
                        styles.breakdownLabel,
                        {color: colors.textPrimary},
                      ]}>
                      Cancellation Fees
                    </Text>
                    <Text
                      style={[
                        styles.breakdownSub,
                        {color: colors.textTertiary},
                      ]}>
                      From cancelled bookings
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.breakdownAmount,
                    {color: colors.error},
                  ]}>
                  {formatCurrency(breakdown.cancellationFees)}
                </Text>
              </View>
            )}

            {breakdown.unpaidCompletedTasks > 0 && (
              <View style={styles.breakdownRow}>
                <View style={styles.breakdownItem}>
                  <Icon
                    name="briefcase-check"
                    size={18}
                    color={colors.warning}
                    style={styles.breakdownIcon}
                  />
                  <View>
                    <Text
                      style={[
                        styles.breakdownLabel,
                        {color: colors.textPrimary},
                      ]}>
                      Unpaid Completed Tasks
                    </Text>
                    <Text
                      style={[
                        styles.breakdownSub,
                        {color: colors.textTertiary},
                      ]}>
                      Tasks awaiting payment
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.breakdownAmount,
                    {color: colors.warning},
                  ]}>
                  {formatCurrency(breakdown.unpaidCompletedTasks)}
                </Text>
              </View>
            )}

            {breakdown.otherCharges > 0 && (
              <View style={styles.breakdownRow}>
                <View style={styles.breakdownItem}>
                  <Icon
                    name="cash-plus"
                    size={18}
                    color={colors.info}
                    style={styles.breakdownIcon}
                  />
                  <View>
                    <Text
                      style={[
                        styles.breakdownLabel,
                        {color: colors.textPrimary},
                      ]}>
                      Other Charges
                    </Text>
                    <Text
                      style={[
                        styles.breakdownSub,
                        {color: colors.textTertiary},
                      ]}>
                      Additional fees
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.breakdownAmount,
                    {color: colors.textSecondary},
                  ]}>
                  {formatCurrency(breakdown.otherCharges)}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.totalRow,
                {borderTopColor: colors.border},
              ]}>
              <Text
                style={[
                  styles.totalLabel,
                  {color: colors.textPrimary},
                ]}>
                Total Due
              </Text>
              <Text
                style={[
                  styles.totalAmount,
                  {color: colors.error},
                ]}>
                {formatCurrency(outstandingBalance)}
              </Text>
            </View>
          </View>
        )}

        {/* Payment Info Card */}
        <View
          style={[
            styles.card,
            {backgroundColor: colors.card},
            Shadows.md,
          ]}>
          <View style={styles.paymentInfoRow}>
            <Icon
              name="shield-check"
              size={20}
              color={colors.success}
              style={styles.paymentInfoIcon}
            />
            <Text
              style={[
                styles.paymentInfoText,
                {color: colors.textSecondary},
              ]}>
              Your payment is securely processed via Stripe. WorkersCorner does
              not store your card details.
            </Text>
          </View>
        </View>

        {/* Pay Now Button */}
        <View style={styles.payButtonContainer}>
          <Button
            title={`Pay ${formatCurrency(outstandingBalance)} Now`}
            onPress={handlePayNow}
            variant="primary"
            size="lg"
            isLoading={paying || stripeLoading}
            disabled={outstandingBalance <= 0 || paying || stripeLoading}
            leftIcon={
              <Icon name="credit-card" size={18} color="#FFF" />
            }
          />
        </View>

        {/* Payment History Link */}
        <TouchableOpacity
          style={styles.historyLink}
          onPress={navigateToPaymentHistory}>
          <Icon name="history" size={16} color={colors.primary} />
          <Text
            style={[
              styles.historyLinkText,
              {color: colors.primary},
            ]}>
            View Payment History
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  backButton: {
    padding: Spacing.sm,
    marginLeft: -Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  // Warning Card
  warningCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  warningIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  warningTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xs,
  },
  warningAmount: {
    fontSize: FontSize.h2,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.sm,
  },
  warningDescription: {
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  // Card
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  // Breakdown
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  breakdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  breakdownIcon: {
    marginRight: Spacing.md,
  },
  breakdownLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  breakdownSub: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  breakdownAmount: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
  },
  totalAmount: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
  },
  // Payment Info
  paymentInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  paymentInfoIcon: {
    marginRight: Spacing.md,
    marginTop: Spacing.xxs,
  },
  paymentInfoText: {
    flex: 1,
    fontSize: FontSize.bodySmall,
    lineHeight: 20,
  },
  // Pay Button
  payButtonContainer: {
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  // History Link
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  historyLinkText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
});

export default DebtSettlementScreen;
