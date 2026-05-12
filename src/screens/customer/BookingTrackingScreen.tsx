/**
 * WorkersCorner - BookingTrackingScreen
 * Real-time booking status tracker with vertical timeline stepper,
 * context-aware action buttons, cancellation warning with countdown,
 * and Stripe PaymentSheet integration for payment completion
 */

import React, {useState, useEffect, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Animated,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {
  BookingStatus,
  MovementStatus,
  PaymentStatus,
} from '@constants/classifications';
import {useStore, useAuthUser} from '@stores/useStore';
import Button from '@components/common/Button';
import Avatar from '@components/common/Avatar';
import LoadingSpinner from '@components/common/LoadingSpinner';
import StatusBadge from '@components/booking/StatusBadge';
import RatingModal from '@components/booking/RatingModal';
import useStripePayment from '@hooks/useStripePayment';
import bookingApi from '@services/bookingApi';
import paymentApi from '@services/paymentApi';
import {Booking} from '@types';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatDateTime,
  getRelativeTime,
} from '@utils/helpers';

type TrackingRouteParams = {
  bookingId: string;
};

// Timeline step definitions
interface TimelineStep {
  id: string;
  label: string;
  icon: string;
  status: 'completed' | 'active' | 'pending';
  timestamp?: string;
  detail?: string;
  isPulse?: boolean;
}

const BookingTrackingScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{params: TrackingRouteParams}, 'params'>>();
  const {bookingId} = route.params;
  const colors = Colors.light;
  const user = useAuthUser();

  const bookings = useStore(state => state.bookings);
  const updateBooking = useStore(state => state.updateBooking);

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancellationInfo, setCancellationInfo] = useState<{
    feeAmount: number;
    feePercentage: number;
    minutesRemaining: number;
    inFeeWindow: boolean;
  } | null>(null);
  const [ratingModalVisible, setRatingModalVisible] = useState(false);

  const {
    loading: paymentLoading,
    initializePayment,
    presentPaymentSheet,
    reset: resetStripe,
  } = useStripePayment();

  // Get booking from store or fetch
  useEffect(() => {
    const existing = bookings.find(b => b.id === bookingId);
    if (existing) {
      setBooking(existing);
      setLoading(false);
    } else {
      fetchBooking();
    }
  }, [bookingId, bookings]);

  const fetchBooking = async () => {
    try {
      const data = await bookingApi.getBookingDetail(bookingId);
      setBooking(data);
      updateBooking(bookingId, data);
    } catch (err) {
      Alert.alert('Error', 'Failed to load booking details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchBooking();
  }, [bookingId]);

  // Build timeline from booking status
  const timelineSteps: TimelineStep[] = useMemo(() => {
    if (!booking) return [];

    const steps: TimelineStep[] = [
      {
        id: 'requested',
        label: 'Booking Requested',
        icon: 'send-check',
        status: 'completed',
        timestamp: booking.createdAt,
      },
      {
        id: 'assigned',
        label: 'Worker Assigned',
        icon: 'account-check',
        status:
          booking.status === BookingStatus.PENDING_ACCEPTANCE
            ? 'active'
            : 'completed',
        detail: booking.workerId ? 'Worker accepted' : 'Finding worker...',
        timestamp: booking.status !== BookingStatus.PENDING_ACCEPTANCE
          ? booking.updatedAt
          : undefined,
      },
      {
        id: 'accepted',
        label: 'Worker Accepted',
        icon: 'handshake',
        status:
          booking.status === BookingStatus.ACCEPTED
            ? 'active'
            : ['ON_THE_MOVE', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(
                booking.status,
              )
            ? 'completed'
            : 'pending',
        timestamp: booking.status !== BookingStatus.PENDING_ACCEPTANCE
          ? booking.updatedAt
          : undefined,
      },
      {
        id: 'payment',
        label: 'Payment Complete',
        icon: 'credit-card-check',
        status:
          booking.paymentStatus === PaymentStatus.PAID
            ? 'completed'
            : booking.status === BookingStatus.ACCEPTED
            ? 'active'
            : 'pending',
        detail:
          booking.paymentStatus === PaymentStatus.PAID
            ? 'Paid via Stripe'
            : 'Payment required',
      },
      {
        id: 'on_the_move',
        label: 'Worker On The Move',
        icon: 'truck-delivery',
        status:
          booking.movementStatus === MovementStatus.ON_THE_MOVE
            ? 'active'
            : ['ARRIVED', 'IN_PROGRESS', 'COMPLETED'].includes(
                booking.movementStatus,
              )
            ? 'completed'
            : 'pending',
        detail: booking.startedAt
          ? `Started ${getRelativeTime(new Date(booking.startedAt))}`
          : undefined,
        isPulse: booking.movementStatus === MovementStatus.ON_THE_MOVE,
      },
      {
        id: 'arrived',
        label: 'Worker Arrived',
        icon: 'map-marker-check',
        status:
          booking.movementStatus === MovementStatus.ARRIVED
            ? 'active'
            : booking.status === 'IN_PROGRESS' || booking.status === 'COMPLETED'
            ? 'completed'
            : 'pending',
      },
      {
        id: 'complete',
        label: 'Job Complete',
        icon: 'check-circle',
        status:
          booking.status === 'COMPLETED'
            ? 'completed'
            : booking.status === 'IN_PROGRESS'
            ? 'active'
            : 'pending',
        timestamp: booking.completedAt || undefined,
      },
    ];

    return steps;
  }, [booking]);

  // Context-aware action button
  const actionButton = useMemo(() => {
    if (!booking) return null;

    // ACCEPTED_AWAITING_PAYMENT: Pay Now
    if (
      booking.status === BookingStatus.ACCEPTED &&
      booking.paymentStatus === PaymentStatus.AWAITING_PAYMENT
    ) {
      return {
        label: 'Complete Payment',
        icon: 'credit-card',
        variant: 'primary' as const,
        action: () => handlePayment(),
      };
    }

    // ON_THE_MOVE: Track Worker
    if (booking.movementStatus === MovementStatus.ON_THE_MOVE) {
      return {
        label: 'Track Worker',
        icon: 'map-marker-path',
        variant: 'primary' as const,
        action: () => handleTrackWorker(),
      };
    }

    // ARRIVED: Confirm Worker Arrived (passive notification)
    if (booking.movementStatus === MovementStatus.ARRIVED) {
      return {
        label: 'Worker Has Arrived',
        icon: 'map-marker-check',
        variant: 'secondary' as const,
        action: null, // Passive info
        disabled: true,
      };
    }

    // COMPLETED_WORKER (worker confirmed, need customer confirm)
    if (booking.status === 'COMPLETED_WORKER') {
      return {
        label: 'Confirm Completion',
        icon: 'check-circle',
        variant: 'primary' as const,
        action: () => setRatingModalVisible(true),
      };
    }

    // FINALIZED: Leave Review if not yet reviewed
    if (booking.status === 'COMPLETED' && !booking.customerRating) {
      return {
        label: 'Leave a Review',
        icon: 'star',
        variant: 'primary' as const,
        action: () => setRatingModalVisible(true),
      };
    }

    return null;
  }, [booking]);

  // Can cancel?
  const canCancel = useMemo(() => {
    if (!booking) return false;
    return (
      booking.paymentStatus !== PaymentStatus.PAID &&
      !['COMPLETED', 'CANCELLED', 'DISPUTED'].includes(booking.status)
    );
  }, [booking]);

  // Handlers
  const handlePayment = async () => {
    if (!booking) return;
    setActionLoading(true);

    try {
      const result = await initializePayment(booking.id);
      if (result.success) {
        const presentResult = await presentPaymentSheet();
        if (presentResult.success) {
          Alert.alert('Payment Successful', 'Your booking is confirmed!');
          await fetchBooking();
        } else if (presentResult.errorCode !== 'CANCELLED') {
          Alert.alert('Payment Failed', presentResult.error || 'Please try again.');
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to initialize payment.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Payment failed.');
    } finally {
      setActionLoading(false);
      resetStripe();
    }
  };

  const handleTrackWorker = () => {
    // Open map to track worker
    Alert.alert('Track Worker', 'Opening live worker location map...');
    // navigation.navigate('WorkerMap', { bookingId });
  };

  const handleConfirmCompletion = async (
    rating: number,
    review: string,
    tip: number,
  ) => {
    if (!booking) return;
    setActionLoading(true);

    try {
      const result = await bookingApi.confirmCustomerCompletion(booking.id, {
        rating,
        review,
        tip,
      });
      updateBooking(booking.id, result);
      setBooking(result);
      setRatingModalVisible(false);
      Alert.alert('Thank You!', 'Your confirmation has been submitted.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit confirmation.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSkipRating = () => {
    setRatingModalVisible(false);
  };

  const initiateCancel = async () => {
    if (!booking) return;

    try {
      const info = await bookingApi.getCancellationFeeInfo(booking.id);
      setCancellationInfo(info);
      setCancelModalVisible(true);
    } catch (err) {
      // If we can't get fee info, show generic cancel
      setCancellationInfo(null);
      setCancelModalVisible(true);
    }
  };

  const confirmCancel = async () => {
    if (!booking) return;
    setActionLoading(true);

    try {
      const result = await bookingApi.cancelBooking(
        booking.id,
        cancelReason || undefined,
      );
      updateBooking(booking.id, result);
      setBooking(result);
      setCancelModalVisible(false);
      setCancelReason('');

      const feeMsg =
        result.cancellationFee && result.cancellationFee > 0
          ? ` A cancellation fee of ${formatCurrency(result.cancellationFee)} was applied.`
          : '';
      Alert.alert('Booking Cancelled', `Your booking has been cancelled.${feeMsg}`);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to cancel booking.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          {backgroundColor: colors.background},
        ]}>
        <LoadingSpinner message="Loading booking details..." />
      </View>
    );
  }

  if (!booking) {
    return (
      <View
        style={[
          styles.loadingContainer,
          {backgroundColor: colors.background},
        ]}>
        <Text style={{color: colors.textSecondary}}>Booking not found</Text>
        <Button
          title="Go Back"
          onPress={() => navigation.goBack()}
          variant="primary"
          style={{marginTop: Spacing.lg}}
        />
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
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, {color: colors.textPrimary}]}>
            Booking Details
          </Text>
          <StatusBadge status={booking.status} size="sm" />
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Service Summary */}
        <View
          style={[
            styles.card,
            {backgroundColor: colors.card},
            Shadows.md,
          ]}>
          <View style={styles.serviceRow}>
            <Avatar
              firstName={booking.service?.owner?.firstName || 'W'}
              lastName={booking.service?.owner?.lastName || 'C'}
              uri={booking.service?.owner?.avatar}
              size="lg"
            />
            <View style={styles.serviceInfo}>
              <Text
                style={[styles.workerName, {color: colors.textPrimary}]}>
                {booking.service?.owner?.firstName}{' '}
                {booking.service?.owner?.lastName}
              </Text>
              <Text
                style={[
                  styles.serviceText,
                  {color: colors.textSecondary},
                ]}>
                {booking.service?.taxonomy?.professionSkill}
              </Text>
              <View style={styles.priceRow}>
                <Icon name="cash" size={14} color={colors.primary} />
                <Text
                  style={[styles.priceText, {color: colors.primary}]}>
                  {formatCurrency(booking.totalAmount)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Icon name="calendar" size={16} color={colors.gray400} />
              <Text style={[styles.detailText, {color: colors.textSecondary}]}>
                {booking.scheduledAt
                  ? formatDate(booking.scheduledAt, 'medium')
                  : 'Not scheduled'}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="clock" size={16} color={colors.gray400} />
              <Text style={[styles.detailText, {color: colors.textSecondary}]}>
                {booking.scheduledAt ? formatTime(booking.scheduledAt) : '--'}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="map-marker" size={16} color={colors.gray400} />
              <Text
                style={[styles.detailText, {color: colors.textSecondary}]}
                numberOfLines={1}>
                {booking.locationCoords?.address || 'Location set'}
              </Text>
            </View>
          </View>
        </View>

        {/* Timeline */}
        <View
          style={[
            styles.card,
            {backgroundColor: colors.card},
            Shadows.md,
          ]}>
          <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            Status Timeline
          </Text>

          <View style={styles.timeline}>
            {timelineSteps.map((step, index) => (
              <View key={step.id} style={styles.timelineItem}>
                {/* Connector line */}
                {index < timelineSteps.length - 1 && (
                  <View
                    style={[
                      styles.timelineConnector,
                      {
                        backgroundColor:
                          step.status === 'completed'
                            ? colors.success
                            : colors.gray200,
                      },
                    ]}
                  />
                )}

                {/* Icon */}
                <View
                  style={[
                    styles.timelineIcon,
                    {
                      backgroundColor:
                        step.status === 'completed'
                          ? colors.successLight
                          : step.status === 'active'
                          ? colors.primaryLight
                          : colors.gray100,
                      borderColor:
                        step.status === 'completed'
                          ? colors.success
                          : step.status === 'active'
                          ? colors.primary
                          : colors.gray200,
                    },
                  ]}>
                  {step.isPulse && step.status === 'active' ? (
                    <View style={styles.pulseContainer}>
                      <Animated.View style={styles.pulseRing} />
                      <Icon
                        name={step.icon}
                        size={18}
                        color={colors.primary}
                      />
                    </View>
                  ) : (
                    <Icon
                      name={step.icon}
                      size={18}
                      color={
                        step.status === 'completed'
                          ? colors.success
                          : step.status === 'active'
                          ? colors.primary
                          : colors.gray300
                      }
                    />
                  )}
                </View>

                {/* Content */}
                <View style={styles.timelineContent}>
                  <Text
                    style={[
                      styles.timelineLabel,
                      {
                        color:
                          step.status === 'pending'
                            ? colors.textTertiary
                            : colors.textPrimary,
                      },
                    ]}>
                    {step.label}
                  </Text>
                  {step.detail && (
                    <Text
                      style={[
                        styles.timelineDetail,
                        {
                          color:
                            step.status === 'active'
                              ? colors.primary
                              : colors.textSecondary,
                        },
                      ]}>
                      {step.detail}
                    </Text>
                  )}
                  {step.timestamp && step.status === 'completed' && (
                    <Text
                      style={[
                        styles.timelineTime,
                        {color: colors.textTertiary},
                      ]}>
                      {formatDateTime(step.timestamp)}
                    </Text>
                  )}
                </View>

                {/* Checkmark for completed */}
                {step.status === 'completed' && (
                  <Icon
                    name="check-circle"
                    size={20}
                    color={colors.success}
                    style={styles.timelineCheck}
                  />
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Notes */}
        {booking.customerNotes && (
          <View
            style={[
              styles.card,
              {backgroundColor: colors.card},
              Shadows.md,
            ]}>
            <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>
              Your Notes
            </Text>
            <Text style={{color: colors.textSecondary}}>
              {booking.customerNotes}
            </Text>
          </View>
        )}

        {/* Action Buttons */}
        {actionButton && (
          <View style={styles.actionContainer}>
            <Button
              title={actionButton.label}
              onPress={actionButton.action || (() => {})}
              variant={actionButton.variant}
              size="lg"
              isLoading={actionLoading || paymentLoading}
              disabled={actionButton.disabled || actionLoading}
              leftIcon={
                <Icon name={actionButton.icon} size={18} color="#FFF" />
              }
            />
          </View>
        )}

        {/* Cancel Button */}
        {canCancel && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={initiateCancel}
            disabled={actionLoading}>
            <Icon name="cancel" size={16} color={colors.error} />
            <Text style={[styles.cancelText, {color: colors.error}]}>
              Cancel Booking
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Cancellation Warning Modal */}
      <Modal
        visible={cancelModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelModalVisible(false)}>
        <View
          style={[
            styles.modalOverlay,
            {backgroundColor: colors.overlay},
          ]}>
          <View
            style={[
              styles.cancelModal,
              {backgroundColor: colors.modal},
              Shadows.xl,
            ]}>
            {cancellationInfo?.inFeeWindow ? (
              // Fee window warning
              <>
                <View
                  style={[
                    styles.cancelWarningIcon,
                    {backgroundColor: colors.errorLight},
                  ]}>
                  <Icon
                    name="alert-octagon"
                    size={32}
                    color={colors.error}
                  />
                </View>
                <Text
                  style={[
                    styles.cancelWarningTitle,
                    {color: colors.error},
                  ]}>
                  Cancellation Fee Applies
                </Text>
                <Text
                  style={[
                    styles.cancelWarningText,
                    {color: colors.textSecondary},
                  ]}>
                  A cancellation fee of{' '}
                  <Text style={{fontWeight: FontWeight.bold as any}}>
                    {formatCurrency(cancellationInfo.feeAmount)} (
                    {cancellationInfo.feePercentage}%)
                  </Text>{' '}
                  will apply because the worker is already on the move and
                  there are{' '}
                  <Text style={{fontWeight: FontWeight.bold as any}}>
                    {Math.ceil(cancellationInfo.minutesRemaining)} minutes
                  </Text>{' '}
                  remaining in the fee window.
                </Text>
                <View style={styles.countdownBox}>
                  <Icon name="timer-sand" size={20} color={colors.warning} />
                  <Text
                    style={[
                      styles.countdownText,
                      {color: colors.warning},
                    ]}>
                    Fee window expires in{' '}
                    {Math.ceil(cancellationInfo.minutesRemaining)} minutes
                  </Text>
                </View>
              </>
            ) : (
              // Standard cancel
              <>
                <View
                  style={[
                    styles.cancelWarningIcon,
                    {backgroundColor: colors.warningLight},
                  ]}>
                  <Icon
                    name="alert"
                    size={32}
                    color={colors.warning}
                  />
                </View>
                <Text
                  style={[
                    styles.cancelWarningTitle,
                    {color: colors.warning},
                  ]}>
                  Cancel Booking?
                </Text>
                <Text
                  style={[
                    styles.cancelWarningText,
                    {color: colors.textSecondary},
                  ]}>
                  Are you sure you want to cancel this booking? This action
                  cannot be undone.
                </Text>
              </>
            )}

            {/* Reason Input (always required) */}
            <View style={styles.reasonContainer}>
              <Text
                style={[
                  styles.reasonLabel,
                  {color: colors.textSecondary},
                ]}>
                Reason for cancellation (required)
              </Text>
              <TextInput
                style={[
                  styles.reasonInput,
                  {
                    backgroundColor: colors.gray100,
                    color: colors.textPrimary,
                    borderColor: colors.border,
                  },
                ]}
                multiline
                numberOfLines={3}
                maxLength={300}
                placeholder="Please tell us why you're cancelling..."
                placeholderTextColor={colors.textTertiary}
                value={cancelReason}
                onChangeText={setCancelReason}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.cancelActions}>
              <Button
                title="Keep Booking"
                onPress={() => {
                  setCancelModalVisible(false);
                  setCancelReason('');
                }}
                variant="secondary"
                size="md"
              />
              <Button
                title={
                  cancellationInfo?.inFeeWindow
                    ? `Cancel & Pay ${formatCurrency(cancellationInfo.feeAmount)}`
                    : 'Confirm Cancel'
                }
                onPress={confirmCancel}
                variant="danger"
                size="md"
                disabled={!cancelReason.trim() || actionLoading}
                isLoading={actionLoading}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Rating Modal */}
      <RatingModal
        visible={ratingModalVisible}
        workerName={
          booking.service?.owner
            ? `${booking.service.owner.firstName} ${booking.service.owner.lastName}`
            : 'Worker'
        }
        onSubmit={handleConfirmCompletion}
        onSkip={handleSkipRating}
        loading={actionLoading}
      />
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
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.xs,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  // Service Summary
  serviceRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  serviceInfo: {
    flex: 1,
  },
  workerName: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  serviceText: {
    fontSize: FontSize.bodySmall,
    marginBottom: Spacing.xs,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  priceText: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  detailText: {
    fontSize: FontSize.bodySmall,
  },
  // Timeline
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  timeline: {
    paddingLeft: Spacing.sm,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
    minHeight: 60,
  },
  timelineConnector: {
    position: 'absolute',
    left: 19,
    top: 40,
    width: 2,
    height: 40,
    zIndex: 0,
  },
  timelineIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginRight: Spacing.md,
    zIndex: 1,
  },
  pulseContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.primaryLight,
    opacity: 0.4,
  },
  timelineContent: {
    flex: 1,
    paddingTop: Spacing.xs,
  },
  timelineLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
  timelineDetail: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  timelineTime: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  timelineCheck: {
    marginLeft: Spacing.sm,
    marginTop: Spacing.xs,
  },
  // Actions
  actionContainer: {
    marginBottom: Spacing.md,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
  },
  cancelText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
    textDecorationLine: 'underline',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  cancelModal: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  cancelWarningIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  cancelWarningTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  cancelWarningText: {
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  countdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.warningLight,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.radiusMd,
    marginBottom: Spacing.md,
  },
  countdownText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.semiBold as any,
  },
  reasonContainer: {
    width: '100%',
    marginBottom: Spacing.lg,
  },
  reasonLabel: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
    marginBottom: Spacing.xs,
  },
  reasonInput: {
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    minHeight: 80,
    fontSize: FontSize.body,
    textAlignVertical: 'top',
  },
  cancelActions: {
    width: '100%',
    gap: Spacing.sm,
  },
});

export default BookingTrackingScreen;
