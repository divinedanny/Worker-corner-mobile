/**
 * WorkersCorner - TalentBookingsScreen (Complete Rewrite)
 * 3 Tabs: Requests (PENDING) | Active (ACCEPTED, PAID, ON_THE_MOVE, ARRIVED) | History
 * Request cards with Accept/Reject, Active booking detail with status actions,
 * History with earnings and ratings
 */

import React, {useState, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useNavigation} from '@react-navigation/native';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {
  BookingStatus,
  MovementStatus,
  PaymentStatus,
} from '@constants/classifications';
import {useStore} from '@stores/useStore';
import Button from '@components/common/Button';
import Avatar from '@components/common/Avatar';
import LoadingSpinner, {SkeletonList} from '@components/common/LoadingSpinner';
import StatusBadge from '@components/booking/StatusBadge';
import bookingApi from '@services/bookingApi';
import {Booking} from '@types';
import {
  formatCurrency,
  formatDate,
  formatTime,
  getRelativeTime,
} from '@utils/helpers';

type BookingTab = 'requests' | 'active' | 'history';

const TalentBookingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const colors = Colors.light;
  const bookings = useStore(state => state.bookings);
  const updateBooking = useStore(state => state.updateBooking);
  const setBookings = useStore(state => state.setBookings);

  const [activeTab, setActiveTab] = useState<BookingTab>('requests');
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Reject modal
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectingBookingId, setRejectingBookingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Complete job modal
  const [completeModalVisible, setCompleteModalVisible] = useState(false);
  const [completingBookingId, setCompletingBookingId] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');

  // Active booking detail view
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Tab definitions
  const tabs: {key: BookingTab; label: string; icon: string}[] = [
    {key: 'requests', label: 'Requests', icon: 'bell'},
    {key: 'active', label: 'Active', icon: 'calendar-clock'},
    {key: 'history', label: 'History', icon: 'history'},
  ];

  // Filter bookings
  const filteredBookings = useMemo(() => {
    switch (activeTab) {
      case 'requests':
        return bookings.filter(
          b => b.status === BookingStatus.PENDING_ACCEPTANCE,
        );
      case 'active':
        return bookings.filter(b =>
          [
            BookingStatus.ACCEPTED,
            BookingStatus.ON_THE_MOVE,
            BookingStatus.ARRIVED,
            BookingStatus.IN_PROGRESS,
          ].includes(b.status),
        );
      case 'history':
        return bookings.filter(b =>
          ['COMPLETED', 'CANCELLED', 'DISPUTED'].includes(b.status),
        );
      default:
        return [];
    }
  }, [bookings, activeTab]);

  const requestCount = bookings.filter(
    b => b.status === BookingStatus.PENDING_ACCEPTANCE,
  ).length;

  // Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await bookingApi.getWorkerBookings();
      setBookings(response.data);
    } catch (err) {
      console.warn('[TalentBookings] Refresh failed:', err);
    } finally {
      setRefreshing(false);
    }
  }, [setBookings]);

  // Actions
  const handleAccept = async (bookingId: string) => {
    setActionLoading(bookingId);
    try {
      const result = await bookingApi.acceptBooking(bookingId);
      updateBooking(bookingId, result);
      Alert.alert('Booking Accepted', 'You have accepted this booking.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to accept booking.');
    } finally {
      setActionLoading(null);
    }
  };

  const openRejectModal = (bookingId: string) => {
    setRejectingBookingId(bookingId);
    setRejectReason('');
    setRejectModalVisible(true);
  };

  const handleReject = async () => {
    if (!rejectingBookingId) return;

    setActionLoading(rejectingBookingId);
    setRejectModalVisible(false);

    try {
      const result = await bookingApi.rejectBooking(
        rejectingBookingId,
        rejectReason || undefined,
      );
      updateBooking(rejectingBookingId, result);
      Alert.alert('Booking Rejected', 'You have rejected this booking.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reject booking.');
    } finally {
      setActionLoading(null);
      setRejectingBookingId(null);
      setRejectReason('');
    }
  };

  const handleStartJob = async (bookingId: string) => {
    setActionLoading(bookingId);
    try {
      const result = await bookingApi.updateMovementStatus(bookingId, {
        status: 'ON_THE_MOVE',
      });
      updateBooking(bookingId, result);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update status.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleArrived = async (bookingId: string) => {
    setActionLoading(bookingId);
    try {
      const result = await bookingApi.updateMovementStatus(bookingId, {
        status: 'ARRIVED',
      });
      updateBooking(bookingId, result);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update status.');
    } finally {
      setActionLoading(null);
    }
  };

  const openCompleteModal = (bookingId: string) => {
    setCompletingBookingId(bookingId);
    setCompletionNotes('');
    setCompleteModalVisible(true);
  };

  const handleCompleteJob = async () => {
    if (!completingBookingId) return;

    setActionLoading(completingBookingId);
    setCompleteModalVisible(false);

    try {
      const result = await bookingApi.confirmWorkerCompletion(
        completingBookingId,
        {
          notes: completionNotes || undefined,
        },
      );
      updateBooking(completingBookingId, result);
      Alert.alert(
        'Job Completed',
        'You have marked this job as complete. Awaiting customer confirmation.',
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete job.');
    } finally {
      setActionLoading(null);
      setCompletingBookingId(null);
      setCompletionNotes('');
    }
  };

  // Render request card
  const renderRequestCard = (booking: Booking) => (
    <View
      key={booking.id}
      style={[
        styles.requestCard,
        {backgroundColor: colors.card},
        Shadows.md,
      ]}>
      <View style={styles.requestHeader}>
        <Avatar
          firstName={booking.service?.owner?.firstName || 'C'}
          lastName={booking.service?.owner?.lastName || ''}
          uri={booking.service?.owner?.avatar}
          size="md"
        />
        <View style={styles.requestInfo}>
          <Text style={[styles.customerName, {color: colors.textPrimary}]}>
            {booking.service?.owner?.firstName}{' '}
            {booking.service?.owner?.lastName}
          </Text>
          <Text style={[styles.requestService, {color: colors.textSecondary}]}>
            {booking.service?.taxonomy?.professionSkill}
          </Text>
        </View>
        <View style={styles.requestAmount}>
          <Text style={[styles.amountText, {color: colors.primary}]}>
            {formatCurrency(booking.totalAmount)}
          </Text>
        </View>
      </View>

      <View style={styles.requestDetails}>
        <View style={styles.requestDetail}>
          <Icon name="clock-outline" size={14} color={colors.gray400} />
          <Text style={[styles.requestDetailText, {color: colors.textSecondary}]}>
            {booking.duration} {booking.service?.priceType?.toLowerCase()}
          </Text>
        </View>
        <View style={styles.requestDetail}>
          <Icon name="calendar" size={14} color={colors.gray400} />
          <Text style={[styles.requestDetailText, {color: colors.textSecondary}]}>
            {booking.scheduledAt
              ? formatDate(booking.scheduledAt, 'medium')
              : 'Flexible'}
          </Text>
        </View>
        <View style={styles.requestDetail}>
          <Icon name="map-marker" size={14} color={colors.gray400} />
          <Text
            style={[styles.requestDetailText, {color: colors.textSecondary}]}
            numberOfLines={1}>
            {booking.locationCoords?.address || 'Location set'}
          </Text>
        </View>
      </View>

      {booking.customerNotes && (
        <View
          style={[
            styles.notesBox,
            {backgroundColor: colors.gray100},
          ]}>
          <Icon name="note-text" size={14} color={colors.textTertiary} />
          <Text
            style={[styles.notesText, {color: colors.textSecondary}]}
            numberOfLines={2}>
            {booking.customerNotes}
          </Text>
        </View>
      )}

      <View style={styles.requestActions}>
        <Button
          title="Accept"
          onPress={() => handleAccept(booking.id)}
          variant="primary"
          size="md"
          isLoading={actionLoading === booking.id}
          disabled={!!actionLoading}
          leftIcon={<Icon name="check" size={16} color="#FFF" />}
          style={styles.actionButton}
        />
        <Button
          title="Reject"
          onPress={() => openRejectModal(booking.id)}
          variant="outline"
          size="md"
          disabled={!!actionLoading}
          leftIcon={
            <Icon name="close" size={16} color={colors.error} />
          }
          style={styles.actionButton}
        />
      </View>
    </View>
  );

  // Render active booking card
  const renderActiveCard = (booking: Booking) => {
    const canStart =
      booking.paymentStatus === PaymentStatus.PAID &&
      booking.movementStatus === MovementStatus.NOT_STARTED;
    const canArrive =
      booking.movementStatus === MovementStatus.ON_THE_MOVE;
    const canComplete =
      booking.movementStatus === MovementStatus.ARRIVED;

    return (
      <TouchableOpacity
        key={booking.id}
        activeOpacity={0.9}
        onPress={() => setSelectedBooking(booking)}>
        <View
          style={[
            styles.activeCard,
            {backgroundColor: colors.card},
            Shadows.md,
          ]}>
          <View style={styles.activeHeader}>
            <View>
              <Text
                style={[styles.activeService, {color: colors.textPrimary}]}>
                {booking.service?.taxonomy?.professionSkill}
              </Text>
              <Text
                style={[
                  styles.activeCustomer,
                  {color: colors.textSecondary},
                ]}>
                {booking.service?.owner?.firstName}{' '}
                {booking.service?.owner?.lastName}
              </Text>
            </View>
            <StatusBadge status={booking.status} size="sm" />
          </View>

          <View style={styles.activeDetails}>
            <View style={styles.activeDetail}>
              <Icon name="cash" size={14} color={colors.gray400} />
              <Text
                style={[
                  styles.activeDetailText,
                  {color: colors.textSecondary},
                ]}>
                {formatCurrency(booking.totalAmount)}
              </Text>
            </View>
            <View style={styles.activeDetail}>
              <Icon name="clock" size={14} color={colors.gray400} />
              <Text
                style={[
                  styles.activeDetailText,
                  {color: colors.textSecondary},
                ]}>
                {booking.scheduledAt
                  ? formatTime(booking.scheduledAt)
                  : 'Flexible'}
              </Text>
            </View>
          </View>

          {/* Progress indicator */}
          <View style={styles.progressRow}>
            {['PAID', 'ON_THE_MOVE', 'ARRIVED', 'COMPLETED'].map(
              (step, idx) => {
                const isActive =
                  (step === 'PAID' &&
                    booking.paymentStatus === PaymentStatus.PAID) ||
                  (step === 'ON_THE_MOVE' &&
                    booking.movementStatus === MovementStatus.ON_THE_MOVE) ||
                  (step === 'ARRIVED' &&
                    booking.movementStatus === MovementStatus.ARRIVED) ||
                  (step === 'COMPLETED' &&
                    booking.status === 'COMPLETED_WORKER');

                const stepLabels: Record<string, string> = {
                  PAID: 'Paid',
                  ON_THE_MOVE: 'Moving',
                  ARRIVED: 'Arrived',
                  COMPLETED: 'Done',
                };

                return (
                  <View key={step} style={styles.progressStep}>
                    <View
                      style={[
                        styles.progressDot,
                        {
                          backgroundColor: isActive
                            ? colors.primary
                            : colors.gray200,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.progressLabel,
                        {
                          color: isActive
                            ? colors.primary
                            : colors.textTertiary,
                        },
                      ]}>
                      {stepLabels[step]}
                    </Text>
                    {idx < 3 && (
                      <View
                        style={[
                          styles.progressLine,
                          {
                            backgroundColor:
                              idx <
                              ['PAID', 'ON_THE_MOVE', 'ARRIVED'].indexOf(
                                booking.movementStatus || 'NOT_STARTED',
                              )
                                ? colors.primary
                                : colors.gray200,
                          },
                        ]}
                      />
                    )}
                  </View>
                );
              },
            )}
          </View>

          {/* Action buttons */}
          <View style={styles.activeActions}>
            {canStart && (
              <Button
                title="Start Job"
                onPress={() => handleStartJob(booking.id)}
                variant="primary"
                size="md"
                isLoading={actionLoading === booking.id}
                disabled={!!actionLoading}
                leftIcon={
                  <Icon name="truck-delivery" size={16} color="#FFF" />
                }
              />
            )}
            {canArrive && (
              <Button
                title="I've Arrived"
                onPress={() => handleArrived(booking.id)}
                variant="secondary"
                size="md"
                isLoading={actionLoading === booking.id}
                disabled={!!actionLoading}
                leftIcon={
                  <Icon name="map-marker-check" size={16} color="#FFF" />
                }
              />
            )}
            {canComplete && (
              <Button
                title="Complete Job"
                onPress={() => openCompleteModal(booking.id)}
                variant="success"
                size="md"
                isLoading={actionLoading === booking.id}
                disabled={!!actionLoading}
                leftIcon={
                  <Icon name="check-circle" size={16} color="#FFF" />
                }
              />
            )}
            {!canStart && !canArrive && !canComplete && (
              <Text
                style={[
                  styles.waitingText,
                  {color: colors.textTertiary},
                ]}>
                {booking.paymentStatus !== PaymentStatus.PAID
                  ? 'Awaiting customer payment...'
                  : 'Waiting for next step...'}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Render history card
  const renderHistoryCard = (booking: Booking) => {
    const isCompleted = booking.status === 'COMPLETED';
    const isCancelled = booking.status === 'CANCELLED';

    return (
      <View
        key={booking.id}
        style={[
          styles.historyCard,
          {backgroundColor: colors.card},
          Shadows.md,
        ]}>
        <View style={styles.historyHeader}>
          <View>
            <Text
              style={[styles.historyService, {color: colors.textPrimary}]}>
              {booking.service?.taxonomy?.professionSkill}
            </Text>
            <Text
              style={[
                styles.historyDate,
                {color: colors.textTertiary},
              ]}>
              {booking.completedAt
                ? formatDate(booking.completedAt, 'medium')
                : formatDate(booking.createdAt, 'medium')}
            </Text>
          </View>
          <StatusBadge status={booking.status} size="sm" />
        </View>

        <View style={styles.historyRow}>
          <View style={styles.historyEarning}>
            <Text
              style={[
                styles.historyEarningLabel,
                {color: colors.textTertiary},
              ]}>
              {isCompleted ? 'You earned' : isCancelled ? 'Fee' : 'Amount'}
            </Text>
            <Text
              style={[
                styles.historyEarningValue,
                {
                  color: isCompleted
                    ? colors.success
                    : isCancelled
                    ? colors.error
                    : colors.textPrimary,
                },
              ]}>
              {formatCurrency(booking.totalAmount * 0.9)}
            </Text>
          </View>

          {booking.customerRating && (
            <View style={styles.historyRating}>
              <View style={styles.ratingStars}>
                {[1, 2, 3, 4, 5].map(star => (
                  <Icon
                    key={star}
                    name={
                      star <= (booking.customerRating || 0)
                        ? 'star'
                        : 'star-outline'
                    }
                    size={14}
                    color="#F59E0B"
                  />
                ))}
              </View>
              <Text
                style={[
                  styles.ratingValue,
                  {color: colors.textSecondary},
                ]}>
                {booking.customerRating.toFixed(1)}
              </Text>
            </View>
          )}
        </View>

        {booking.workerNotes && (
          <View style={styles.historyNotes}>
            <Icon name="note-text" size={12} color={colors.textTertiary} />
            <Text
              style={[styles.historyNotesText, {color: colors.textTertiary}]}
              numberOfLines={1}>
              {booking.workerNotes}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.surface}]}>
        <Text style={[styles.title, {color: colors.textPrimary}]}>
          Bookings
        </Text>

        {/* Tabs */}
        <View style={styles.tabs}>
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                activeTab === tab.key && {
                  backgroundColor: colors.primary,
                },
              ]}
              onPress={() => {
                setActiveTab(tab.key);
                setSelectedBooking(null);
              }}>
              <Icon
                name={tab.icon}
                size={16}
                color={
                  activeTab === tab.key
                    ? '#FFF'
                    : colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === tab.key
                        ? '#FFF'
                        : colors.textSecondary,
                  },
                ]}>
                {tab.label}
                {tab.key === 'requests' && requestCount > 0 && (
                  <Text style={styles.tabBadge}> ({requestCount})</Text>
                )}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Content */}
      {selectedBooking && activeTab === 'active' ? (
        // Active Booking Detail View
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }>
          <TouchableOpacity
            style={styles.backToList}
            onPress={() => setSelectedBooking(null)}>
            <Icon name="arrow-left" size={18} color={colors.primary} />
            <Text style={[styles.backToListText, {color: colors.primary}]}>
              Back to list
            </Text>
          </TouchableOpacity>

          {renderActiveCard(selectedBooking)}

          {/* Full details */}
          <View
            style={[
              styles.detailCard,
              {backgroundColor: colors.card},
              Shadows.md,
            ]}>
            <Text
              style={[styles.sectionTitle, {color: colors.textPrimary}]}>
              Booking Details
            </Text>

            <DetailRow
              icon="account"
              label="Customer"
              value={`${selectedBooking.service?.owner?.firstName} ${selectedBooking.service?.owner?.lastName}`}
              colors={colors}
            />
            <DetailRow
              icon="clock-outline"
              label="Duration"
              value={`${selectedBooking.duration} ${selectedBooking.service?.priceType?.toLowerCase()}`}
              colors={colors}
            />
            <DetailRow
              icon="cash"
              label="Total Amount"
              value={formatCurrency(selectedBooking.totalAmount)}
              valueColor={colors.primary}
              colors={colors}
            />
            <DetailRow
              icon="cash-minus"
              label="Platform Fee (10%)"
              value={formatCurrency(selectedBooking.totalAmount * 0.1)}
              colors={colors}
            />
            <DetailRow
              icon="wallet"
              label="Your Earnings"
              value={formatCurrency(selectedBooking.totalAmount * 0.9)}
              valueColor={colors.success}
              colors={colors}
            />
            <DetailRow
              icon="map-marker"
              label="Location"
              value={
                selectedBooking.locationCoords?.address || 'Not specified'
              }
              colors={colors}
            />
            {selectedBooking.customerNotes && (
              <DetailRow
                icon="note-text"
                label="Customer Notes"
                value={selectedBooking.customerNotes}
                colors={colors}
              />
            )}
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }>
          {filteredBookings.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon
                name={
                  activeTab === 'requests'
                    ? 'bell-off'
                    : activeTab === 'active'
                    ? 'calendar-blank'
                    : 'history'
                }
                size={56}
                color={colors.gray300}
              />
              <Text
                style={[
                  styles.emptyTitle,
                  {color: colors.textSecondary},
                ]}>
                {activeTab === 'requests'
                  ? 'No booking requests'
                  : activeTab === 'active'
                  ? 'No active bookings'
                  : 'No booking history'}
              </Text>
              <Text
                style={[styles.emptySub, {color: colors.textTertiary}]}>
                {activeTab === 'requests'
                  ? 'Stay online to receive booking requests'
                  : activeTab === 'active'
                  ? 'Your accepted bookings will appear here'
                  : 'Your completed bookings will appear here'}
              </Text>
            </View>
          ) : (
            filteredBookings.map(booking => {
              switch (activeTab) {
                case 'requests':
                  return renderRequestCard(booking);
                case 'active':
                  return renderActiveCard(booking);
                case 'history':
                  return renderHistoryCard(booking);
              }
            })
          )}
        </ScrollView>
      )}

      {/* Reject Modal */}
      <Modal
        visible={rejectModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectModalVisible(false)}>
        <View
          style={[
            styles.modalOverlay,
            {backgroundColor: colors.overlay},
          ]}>
          <View
            style={[
              styles.modalContent,
              {backgroundColor: colors.modal},
              Shadows.xl,
            ]}>
            <Text
              style={[styles.modalTitle, {color: colors.textPrimary}]}>
              Reject Booking
            </Text>
            <Text
              style={[styles.modalText, {color: colors.textSecondary}]}>
              Please provide a reason for rejecting this booking. This helps us
              improve our service.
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
              placeholder="Reason for rejection..."
              placeholderTextColor={colors.textTertiary}
              value={rejectReason}
              onChangeText={setRejectReason}
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setRejectModalVisible(false)}
                variant="ghost"
                size="md"
              />
              <Button
                title="Reject Booking"
                onPress={handleReject}
                variant="danger"
                size="md"
                isLoading={actionLoading === rejectingBookingId}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Complete Job Modal */}
      <Modal
        visible={completeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCompleteModalVisible(false)}>
        <View
          style={[
            styles.modalOverlay,
            {backgroundColor: colors.overlay},
          ]}>
          <View
            style={[
              styles.modalContent,
              {backgroundColor: colors.modal},
              Shadows.xl,
            ]}>
            <View
              style={[
                styles.completeIcon,
                {backgroundColor: colors.successLight},
              ]}>
              <Icon name="check-circle" size={40} color={colors.success} />
            </View>
            <Text
              style={[styles.modalTitle, {color: colors.textPrimary}]}>
              Complete Job
            </Text>
            <Text
              style={[styles.modalText, {color: colors.textSecondary}]}>
              Add any notes about the completed work. This will be shared with
              the customer.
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
              placeholder="Completion notes (optional)..."
              placeholderTextColor={colors.textTertiary}
              value={completionNotes}
              onChangeText={setCompletionNotes}
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setCompleteModalVisible(false)}
                variant="ghost"
                size="md"
              />
              <Button
                title="Mark as Complete"
                onPress={handleCompleteJob}
                variant="success"
                size="md"
                isLoading={actionLoading === completingBookingId}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Detail row helper component
const DetailRow: React.FC<{
  icon: string;
  label: string;
  value: string;
  valueColor?: string;
  colors: any;
}> = ({icon, label, value, valueColor, colors}) => (
  <View style={styles.detailRow}>
    <View style={styles.detailRowLeft}>
      <Icon name={icon} size={16} color={colors.gray400} />
      <Text style={[styles.detailRowLabel, {color: colors.textSecondary}]}>
        {label}
      </Text>
    </View>
    <Text
      style={[
        styles.detailRowValue,
        {color: valueColor || colors.textPrimary},
      ]}
      numberOfLines={2}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.lg,
  },
  tabs: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.radiusRound,
  },
  tabText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  tabBadge: {
    fontWeight: FontWeight.bold as any,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Spacing.xhuge,
  },
  emptyTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.medium as any,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.body,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  // Request Card
  requestCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  requestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  requestInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  requestService: {
    fontSize: FontSize.bodySmall,
  },
  requestAmount: {
    alignItems: 'flex-end',
  },
  amountText: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  requestDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  requestDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  requestDetailText: {
    fontSize: FontSize.bodySmall,
  },
  notesBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    marginBottom: Spacing.md,
  },
  notesText: {
    flex: 1,
    fontSize: FontSize.bodySmall,
    lineHeight: 18,
  },
  requestActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  // Active Card
  activeCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  activeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  activeService: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  activeCustomer: {
    fontSize: FontSize.bodySmall,
  },
  activeDetails: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  activeDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  activeDetailText: {
    fontSize: FontSize.bodySmall,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  progressStep: {
    alignItems: 'center',
    flex: 1,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: Spacing.xs,
  },
  progressLabel: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
  progressLine: {
    position: 'absolute',
    top: 5,
    right: -30,
    width: 60,
    height: 2,
    zIndex: -1,
  },
  activeActions: {
    marginTop: Spacing.sm,
  },
  waitingText: {
    textAlign: 'center',
    fontSize: FontSize.bodySmall,
    fontStyle: 'italic',
    paddingVertical: Spacing.md,
  },
  // History Card
  historyCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  historyService: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  historyDate: {
    fontSize: FontSize.bodySmall,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyEarning: {},
  historyEarningLabel: {
    fontSize: FontSize.caption,
  },
  historyEarningValue: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  historyRating: {
    alignItems: 'flex-end',
  },
  ratingStars: {
    flexDirection: 'row',
    gap: 2,
  },
  ratingValue: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  historyNotes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  historyNotesText: {
    fontSize: FontSize.caption,
    flex: 1,
  },
  // Back to list
  backToList: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  backToListText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  // Detail card
  detailCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  detailRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  detailRowLabel: {
    fontSize: FontSize.body,
  },
  detailRowValue: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
    flex: 1,
    textAlign: 'right',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalContent: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.sm,
  },
  modalText: {
    fontSize: FontSize.body,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  reasonInput: {
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    minHeight: 80,
    fontSize: FontSize.body,
    textAlignVertical: 'top',
    marginBottom: Spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  completeIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
});

export default TalentBookingsScreen;
