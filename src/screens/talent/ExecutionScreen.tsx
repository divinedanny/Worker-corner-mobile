/**
 * WorkersCorner - ExecutionScreen (Talent Side)
 * Active job display with status-driven action buttons:
 * Start Job -> On The Move -> Arrived -> Complete Job
 * Shows timer, confirmation dialogs, and completion status
 */

import React, {useState, useEffect, useCallback, useMemo, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Animated,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {MovementStatus, BookingStatus} from '@constants/classifications';
import {useStore} from '@stores/useStore';
import bookingApi from '@services/bookingApi';
import {Booking} from '@types';

import Button from '@components/common/Button';
import Avatar from '@components/common/Avatar';
import LoadingSpinner from '@components/common/LoadingSpinner';
import WorkerCompletionModal from '@components/booking/WorkerCompletionModal';
import {
  formatCurrency,
  formatDate,
  formatDuration,
  formatTimeElapsed,
} from '@utils/helpers';

type ExecutionRouteParams = {
  bookingId: string;
};

type ExecutionScreenRouteProp = RouteProp<
  {Execution: ExecutionRouteParams},
  'Execution'
>;

// ============================
// Timer Component
// ============================
const JobTimer: React.FC<{startTime: string}> = ({startTime}) => {
  const colors = Colors.light;
  const [elapsed, setElapsed] = useState(() =>
    Date.now() - new Date(startTime).getTime(),
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Date.now() - new Date(startTime).getTime());
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const {hours, minutes, seconds} = formatElapsed(elapsed);

  return (
    <View style={styles.timerContainer}>
      <Icon name="timer-outline" size={20} color={colors.info} />
      <Text style={[styles.timerText, {color: colors.info}]}>
        {hours}:{minutes}:{seconds}
      </Text>
    </View>
  );
};

function formatElapsed(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    hours: hours.toString().padStart(2, '0'),
    minutes: minutes.toString().padStart(2, '0'),
    seconds: seconds.toString().padStart(2, '0'),
  };
}

// ============================
// Main Screen
// ============================
const ExecutionScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<ExecutionScreenRouteProp>();
  const {bookingId} = route.params;
  const colors = Colors.light;

  // Store
  const updateBooking = useStore(state => state.updateBooking);

  // Local state
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  // Animation refs
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Fetch booking
  useEffect(() => {
    fetchBooking();
  }, [bookingId]);

  // Pulse animation for active status
  useEffect(() => {
    if (
      booking?.movementStatus === MovementStatus.ON_THE_MOVE ||
      booking?.status === BookingStatus.IN_PROGRESS
    ) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      );
      anim.start();
      return () => anim.stop();
    }
  }, [booking?.movementStatus, booking?.status]);

  const fetchBooking = async () => {
    try {
      const data = await bookingApi.getBookingDetail(bookingId);
      setBooking(data);
      updateBooking(bookingId, data);
    } catch (err) {
      Alert.alert('Error', 'Failed to load booking details.');
    } finally {
      setLoading(false);
    }
  };

  // ============================
  // Status Actions
  // ============================

  // 1. Start Job (PAID -> ON_THE_MOVE)
  const handleStartJob = useCallback(async () => {
    Alert.alert(
      'Start Traveling?',
      'Confirm you are starting to travel to the customer location.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Start Moving',
          style: 'default',
          onPress: async () => {
            setActionLoading(true);
            try {
              const result = await bookingApi.updateMovementStatus(
                bookingId,
                {status: 'ON_THE_MOVE'},
              );
              setBooking(result);
              updateBooking(bookingId, result);
              // Start background location tracking (hook into location service)
              Alert.alert('On The Move', 'Location tracking started.');
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to update status.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  }, [bookingId, updateBooking]);

  // 2. I've Arrived (ON_THE_MOVE -> ARRIVED)
  const handleArrived = useCallback(async () => {
    Alert.alert(
      'Confirm Arrival?',
      "Confirm you've arrived at the customer location?",
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: "I've Arrived",
          style: 'default',
          onPress: async () => {
            setActionLoading(true);
            try {
              const result = await bookingApi.updateMovementStatus(
                bookingId,
                {status: 'ARRIVED'},
              );
              setBooking(result);
              updateBooking(bookingId, result);
              // Stop background location tracking
              Alert.alert('Arrived', 'Timer started for job duration.');
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to update status.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  }, [bookingId, updateBooking]);

  // 3. Complete Job (ARRIVED -> COMPLETED_WORKER)
  const handleCompleteJob = useCallback(
    async (notes: string) => {
      setActionLoading(true);
      try {
        const result = await bookingApi.confirmWorkerCompletion(bookingId, {
          notes: notes || undefined,
        });
        setBooking(result);
        updateBooking(bookingId, result);
        setShowCompletionModal(false);
        Alert.alert(
          'Job Marked Complete',
          'Waiting for customer confirmation.',
        );
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to complete job.');
      } finally {
        setActionLoading(false);
      }
    },
    [bookingId, updateBooking],
  );

  // ============================
  // Derived State
  // ============================
  const statusConfig = useMemo(() => {
    if (!booking) return null;

    switch (booking.movementStatus) {
      case MovementStatus.NOT_STARTED:
        return {
          title: 'Ready to Start',
          subtitle: 'Head to the customer location',
          actionButton: {
            label: 'Start Job',
            icon: 'truck-delivery',
            color: colors.info,
            onPress: handleStartJob,
          },
          showTimer: false,
          statusColor: colors.info,
        };

      case MovementStatus.ON_THE_MOVE:
        return {
          title: 'On The Move',
          subtitle: 'Traveling to customer location',
          actionButton: {
            label: "I've Arrived",
            icon: 'map-marker-check',
            color: colors.success,
            onPress: handleArrived,
          },
          showTimer: false,
          statusColor: colors.info,
        };

      case MovementStatus.ARRIVED:
        return {
          title: 'Work In Progress',
          subtitle: 'Perform the agreed service',
          actionButton: {
            label: 'Complete Job',
            icon: 'check-circle',
            color: colors.success,
            onPress: () => setShowCompletionModal(true),
          },
          showTimer: true,
          statusColor: colors.success,
        };

      default:
        return null;
    }
  }, [booking, colors, handleStartJob, handleArrived]);

  // Completion status view
  const isCompletedWorker =
    booking?.status === 'COMPLETED_WORKER' ||
    booking?.status === 'COMPLETED' ||
    booking?.status === BookingStatus.COMPLETED;

  // ============================
  // Render
  // ============================
  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          {backgroundColor: colors.background},
        ]}>
        <LoadingSpinner message="Loading job details..." />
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
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, {color: colors.textPrimary}]}>
          Active Job
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Status Card */}
        <Animated.View
          style={[
            styles.statusCard,
            {
              backgroundColor: colors.surface,
              borderColor: statusConfig?.statusColor || colors.border,
            },
            Shadows.lg,
            {transform: [{scale: pulseAnim}]},
          ]}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: (statusConfig?.statusColor || colors.info) + '20',
              },
            ]}>
            <Icon
              name={
                booking.movementStatus === MovementStatus.ON_THE_MOVE
                  ? 'truck-delivery'
                  : booking.movementStatus === MovementStatus.ARRIVED
                  ? 'hammer-wrench'
                  : 'clock-outline'
              }
              size={24}
              color={statusConfig?.statusColor || colors.info}
            />
          </View>
          <Text
            style={[
              styles.statusTitle,
              {color: statusConfig?.statusColor || colors.textPrimary},
            ]}>
            {isCompletedWorker ? 'Completed' : statusConfig?.title}
          </Text>
          <Text
            style={[
              styles.statusSubtitle,
              {color: colors.textSecondary},
            ]}>
            {isCompletedWorker
              ? 'Waiting for customer confirmation'
              : statusConfig?.subtitle}
          </Text>

          {/* Timer for ARRIVED status */}
          {statusConfig?.showTimer && booking.startedAt && (
            <JobTimer startTime={booking.startedAt} />
          )}

          {/* Waiting indicator for COMPLETED_WORKER */}
          {isCompletedWorker && (
            <View style={styles.waitingContainer}>
              <Icon
                name="account-clock-outline"
                size={32}
                color={colors.warning}
              />
              <Text
                style={[
                  styles.waitingText,
                  {color: colors.textSecondary},
                ]}>
                Customer is reviewing your completion. Payment will be
                released once confirmed.
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Customer Info Card */}
        <View
          style={[
            styles.infoCard,
            {backgroundColor: colors.surface},
            Shadows.md,
          ]}>
          <Text
            style={[styles.cardTitle, {color: colors.textPrimary}]}>
            Customer Details
          </Text>

          <View style={styles.customerRow}>
            <Avatar
              firstName={booking.service?.owner?.firstName || 'C'}
              lastName={booking.service?.owner?.lastName || ''}
              uri={booking.service?.owner?.avatar}
              size="lg"
            />
            <View style={styles.customerInfo}>
              <Text
                style={[
                  styles.customerName,
                  {color: colors.textPrimary},
                ]}>
                {booking.service?.owner?.firstName || 'Customer'}{' '}
                {booking.service?.owner?.lastName || ''}
              </Text>
              <Text
                style={[
                  styles.serviceText,
                  {color: colors.textSecondary},
                ]}>
                {booking.service?.taxonomy?.professionSkill || 'Service'}
              </Text>
            </View>
          </View>

          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Icon name="map-marker" size={16} color={colors.gray400} />
              <Text
                style={[styles.detailText, {color: colors.textSecondary}]}
                numberOfLines={2}>
                {booking.locationCoords?.address || 'Location set'}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="cash" size={16} color={colors.gray400} />
              <Text
                style={[styles.detailText, {color: colors.textSecondary}]}>
                {formatCurrency(booking.totalAmount)}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="clock-outline" size={16} color={colors.gray400} />
              <Text
                style={[styles.detailText, {color: colors.textSecondary}]}>
                {formatDuration(booking.duration)}
              </Text>
            </View>
            {booking.scheduledAt && (
              <View style={styles.detailItem}>
                <Icon name="calendar" size={16} color={colors.gray400} />
                <Text
                  style={[styles.detailText, {color: colors.textSecondary}]}>
                  {formatDate(booking.scheduledAt)}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Notes Card */}
        {booking.customerNotes && (
          <View
            style={[
              styles.infoCard,
              {backgroundColor: colors.surface},
              Shadows.md,
            ]}>
            <Text
              style={[styles.cardTitle, {color: colors.textPrimary}]}>
              Customer Notes
            </Text>
            <Text style={{color: colors.textSecondary}}>
              {booking.customerNotes}
            </Text>
          </View>
        )}

        {/* Action Button */}
        {!isCompletedWorker && statusConfig?.actionButton && (
          <View style={styles.actionContainer}>
            <Button
              title={statusConfig.actionButton.label}
              onPress={statusConfig.actionButton.onPress}
              variant="primary"
              size="lg"
              isLoading={actionLoading}
              disabled={actionLoading}
              leftIcon={
                <Icon
                  name={statusConfig.actionButton.icon}
                  size={20}
                  color="#FFF"
                />
              }
              style={{
                backgroundColor: statusConfig.actionButton.color,
              }}
            />
          </View>
        )}

        {/* Chat shortcut */}
        <TouchableOpacity
          style={[
            styles.chatButton,
            {backgroundColor: colors.surface},
            Shadows.sm,
          ]}
          onPress={() => {
            navigation.navigate('Chat' as never, {
              threadId: booking.id, // Or actual threadId
              bookingId: booking.id,
            } as never);
          }}>
          <Icon name="message-text" size={20} color={colors.primary} />
          <Text style={[styles.chatButtonText, {color: colors.textPrimary}]}>
            Message Customer
          </Text>
          <Icon name="chevron-right" size={18} color={colors.gray400} />
        </TouchableOpacity>
      </ScrollView>

      {/* Completion Modal */}
      <WorkerCompletionModal
        visible={showCompletionModal}
        onSubmit={handleCompleteJob}
        onCancel={() => setShowCompletionModal(false)}
        loading={actionLoading}
      />
    </View>
  );
};

// ============================
// Styles
// ============================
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
    paddingTop: Platform.OS === 'ios' ? 50 : Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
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
    paddingBottom: Spacing.xl,
  },
  statusCard: {
    alignItems: 'center',
    padding: Spacing.xl,
    borderRadius: Spacing.radiusXl,
    borderWidth: 2,
    marginBottom: Spacing.lg,
  },
  statusBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  statusTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.xs,
  },
  statusSubtitle: {
    fontSize: FontSize.body,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: '#DBEAFE',
    borderRadius: Spacing.radiusMd,
  },
  timerText: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    fontVariant: ['tabular-nums'],
  },
  waitingContainer: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  waitingText: {
    fontSize: FontSize.bodySmall,
    textAlign: 'center',
    marginTop: Spacing.sm,
    maxWidth: 260,
  },
  infoCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  cardTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  customerInfo: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  customerName: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  serviceText: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  detailsGrid: {
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    gap: Spacing.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  detailText: {
    fontSize: FontSize.body,
  },
  actionContainer: {
    marginBottom: Spacing.lg,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    gap: Spacing.md,
  },
  chatButtonText: {
    flex: 1,
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
  },
});

export default ExecutionScreen;
