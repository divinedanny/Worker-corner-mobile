/**
 * WorkersCorner - ProviderBookingsScreen
 * 3-tab structure for PROVIDER role: Requests | Active | History
 * Shows bookings for provider AND their assigned individuals
 * Can accept on behalf of individual, commission display per booking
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
import {useStore, useAuthUser, useProvider} from '@stores/useStore';
import Button from '@components/common/Button';
import Avatar from '@components/common/Avatar';
import LoadingSpinner from '@components/common/LoadingSpinner';
import StatusBadge from '@components/booking/StatusBadge';
import bookingApi from '@services/bookingApi';
import {Booking} from '@types';
import {
  formatCurrency,
  formatDate,
  formatTime,
} from '@utils/helpers';

type BookingTab = 'requests' | 'active' | 'history';

const ProviderBookingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const colors = Colors.light;
  const user = useAuthUser();
  const provider = useProvider();
  const bookings = useStore(state => state.bookings);
  const updateBooking = useStore(state => state.updateBooking);
  const setBookings = useStore(state => state.setBookings);

  const [activeTab, setActiveTab] = useState<BookingTab>('requests');
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Accept on behalf modal
  const [acceptModalVisible, setAcceptModalVisible] = useState(false);
  const [acceptingBookingId, setAcceptingBookingId] = useState<string | null>(null);
  const [assignToWorker, setAssignToWorker] = useState('');

  // Tabs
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

  // Commission rate (varies by classification)
  const commissionRate = useMemo(() => {
    switch (user?.classification) {
      case 'SECONDARY':
        return 15;
      case 'TERTIARY':
        return 20;
      default:
        return 10;
    }
  }, [user?.classification]);

  // Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await bookingApi.getProviderBookings();
      setBookings(response.data);
    } catch (err) {
      console.warn('[ProviderBookings] Refresh failed:', err);
    } finally {
      setRefreshing(false);
    }
  }, [setBookings]);

  // Actions
  const openAcceptModal = (bookingId: string) => {
    setAcceptingBookingId(bookingId);
    setAssignToWorker('');
    setAcceptModalVisible(true);
  };

  const handleAcceptOnBehalf = async () => {
    if (!acceptingBookingId) return;

    setActionLoading(acceptingBookingId);
    setAcceptModalVisible(false);

    try {
      // Provider accepts and assigns to a worker
      const result = await bookingApi.acceptBooking(acceptingBookingId);
      updateBooking(acceptingBookingId, result);
      Alert.alert(
        'Booking Accepted',
        assignToWorker
          ? `Assigned to ${assignToWorker}`
          : 'Booking accepted on behalf of your team.',
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to accept booking.');
    } finally {
      setActionLoading(null);
      setAcceptingBookingId(null);
      setAssignToWorker('');
    }
  };

  const handleReject = async (bookingId: string) => {
    setActionLoading(bookingId);
    try {
      const result = await bookingApi.rejectBooking(bookingId);
      updateBooking(bookingId, result);
      Alert.alert('Booking Rejected', 'You have rejected this booking.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reject booking.');
    } finally {
      setActionLoading(null);
    }
  };

  // Commission calculation
  const calculateCommission = (totalAmount: number): number => {
    return (totalAmount * commissionRate) / 100;
  };

  // Render request card (provider can accept on behalf)
  const renderRequestCard = (booking: Booking) => {
    const commission = calculateCommission(booking.totalAmount);
    const netEarnings = booking.totalAmount * 0.9 - commission;

    return (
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
            <Text
              style={[styles.requestService, {color: colors.textSecondary}]}>
              {booking.service?.taxonomy?.professionSkill}
            </Text>
            {booking.workerId && (
              <Text
                style={[
                  styles.assignedWorker,
                  {color: colors.textTertiary},
                ]}>
                Requested: {booking.workerId}
              </Text>
            )}
          </View>
          <View style={styles.amountColumn}>
            <Text style={[styles.amountText, {color: colors.primary}]}>
              {formatCurrency(booking.totalAmount)}
            </Text>
            <Text style={[styles.commissionText, {color: colors.textTertiary}]}>
              Commission: {formatCurrency(commission)}
            </Text>
          </View>
        </View>

        <View style={styles.commissionBreakdown}>
          <View style={styles.commissionRow}>
            <Text style={[styles.commissionLabel, {color: colors.textSecondary}]}>
              Gross
            </Text>
            <Text style={[styles.commissionValue, {color: colors.textPrimary}]}>
              {formatCurrency(booking.totalAmount)}
            </Text>
          </View>
          <View style={styles.commissionRow}>
            <Text style={[styles.commissionLabel, {color: colors.textSecondary}]}>
              Platform Fee (10%)
            </Text>
            <Text style={[styles.commissionValue, {color: colors.error}]}>
              -{formatCurrency(booking.totalAmount * 0.1)}
            </Text>
          </View>
          <View style={styles.commissionRow}>
            <Text style={[styles.commissionLabel, {color: colors.textSecondary}]}>
              Commission ({commissionRate}%)
            </Text>
            <Text style={[styles.commissionValue, {color: colors.warning}]}>
              -{formatCurrency(commission)}
            </Text>
          </View>
          <View
            style={[
              styles.commissionTotal,
              {borderTopColor: colors.border},
            ]}>
            <Text style={[styles.commissionTotalLabel, {color: colors.textPrimary}]}>
              Net to You
            </Text>
            <Text style={[styles.commissionTotalValue, {color: colors.success}]}>
              {formatCurrency(netEarnings)}
            </Text>
          </View>
        </View>

        <View style={styles.requestDetails}>
          <View style={styles.requestDetail}>
            <Icon name="clock-outline" size={14} color={colors.gray400} />
            <Text
              style={[
                styles.requestDetailText,
                {color: colors.textSecondary},
              ]}>
              {booking.duration} {booking.service?.priceType?.toLowerCase()}
            </Text>
          </View>
          <View style={styles.requestDetail}>
            <Icon name="calendar" size={14} color={colors.gray400} />
            <Text
              style={[
                styles.requestDetailText,
                {color: colors.textSecondary},
              ]}>
              {booking.scheduledAt
                ? formatDate(booking.scheduledAt, 'medium')
                : 'Flexible'}
            </Text>
          </View>
        </View>

        <View style={styles.requestActions}>
          <Button
            title="Accept & Assign"
            onPress={() => openAcceptModal(booking.id)}
            variant="primary"
            size="md"
            isLoading={actionLoading === booking.id}
            disabled={!!actionLoading}
            leftIcon={<Icon name="check" size={16} color="#FFF" />}
            style={styles.actionButton}
          />
          <Button
            title="Reject"
            onPress={() => handleReject(booking.id)}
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
  };

  // Render active card
  const renderActiveCard = (booking: Booking) => (
    <View
      key={booking.id}
      style={[
        styles.activeCard,
        {backgroundColor: colors.card},
        Shadows.md,
      ]}>
      <View style={styles.activeHeader}>
        <View>
          <Text style={[styles.activeService, {color: colors.textPrimary}]}>
            {booking.service?.taxonomy?.professionSkill}
          </Text>
          <Text
            style={[styles.activeCustomer, {color: colors.textSecondary}]}>
            {booking.service?.owner?.firstName}{' '}
            {booking.service?.owner?.lastName}
          </Text>
          {booking.workerId && (
            <Text
              style={[
                styles.assignedWorker,
                {color: colors.textTertiary},
              ]}>
              Assigned: {booking.workerId}
            </Text>
          )}
        </View>
        <StatusBadge status={booking.status} size="sm" />
      </View>

      <View style={styles.activeDetails}>
        <View style={styles.activeDetail}>
          <Icon name="cash" size={14} color={colors.gray400} />
          <Text style={[styles.activeDetailText, {color: colors.textSecondary}]}>
            {formatCurrency(booking.totalAmount)}
          </Text>
        </View>
        <View style={styles.activeDetail}>
          <Icon name="clock" size={14} color={colors.gray400} />
          <Text style={[styles.activeDetailText, {color: colors.textSecondary}]}>
            {booking.movementStatus === MovementStatus.ON_THE_MOVE
              ? 'On the move'
              : booking.movementStatus === MovementStatus.ARRIVED
              ? 'Worker arrived'
              : 'Waiting'}
          </Text>
        </View>
      </View>

      {/* Provider earnings for this booking */}
      <View
        style={[
          styles.providerEarnings,
          {backgroundColor: colors.gray100},
        ]}>
        <Text style={[styles.earningsLabel, {color: colors.textSecondary}]}>
          Your commission ({commissionRate}%)
        </Text>
        <Text style={[styles.earningsValue, {color: colors.success}]}>
          {formatCurrency(calculateCommission(booking.totalAmount))}
        </Text>
      </View>
    </View>
  );

  // Render history card
  const renderHistoryCard = (booking: Booking) => {
    const isCompleted = booking.status === 'COMPLETED';
    const commission = calculateCommission(booking.totalAmount);
    const netEarnings = isCompleted
      ? booking.totalAmount * 0.9 - commission
      : 0;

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
              style={[styles.historyDate, {color: colors.textTertiary}]}>
              {booking.completedAt
                ? formatDate(booking.completedAt, 'medium')
                : formatDate(booking.createdAt, 'medium')}
            </Text>
          </View>
          <StatusBadge status={booking.status} size="sm" />
        </View>

        {isCompleted && (
          <View style={styles.historyEarnings}>
            <View style={styles.earningRow}>
              <Text
                style={[styles.earningLabel, {color: colors.textSecondary}]}>
                Commission earned
              </Text>
              <Text
                style={[
                  styles.earningValue,
                  {color: colors.success},
                ]}>
                {formatCurrency(commission)}
              </Text>
            </View>
            <View style={styles.earningRow}>
              <Text
                style={[
                  styles.earningLabel,
                  {color: colors.textSecondary},
                ]}>
                Net to individual
              </Text>
              <Text
                style={[
                  styles.earningValue,
                  {color: colors.textPrimary},
                ]}>
                {formatCurrency(netEarnings)}
              </Text>
            </View>
          </View>
        )}

        {booking.customerRating && (
          <View style={styles.ratingRow}>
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
            <Text style={[styles.ratingText, {color: colors.textSecondary}]}>
              {booking.customerRating.toFixed(1)} - Customer review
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
          Team Bookings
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
              onPress={() => setActiveTab(tab.key)}>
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
                ? 'New requests for your team will appear here'
                : activeTab === 'active'
                ? 'Your active team bookings will appear here'
                : 'Completed team bookings will appear here'}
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

      {/* Accept & Assign Modal */}
      <Modal
        visible={acceptModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAcceptModalVisible(false)}>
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
                styles.acceptIcon,
                {backgroundColor: colors.primaryLight},
              ]}>
              <Icon name="account-check" size={32} color={colors.primary} />
            </View>
            <Text
              style={[styles.modalTitle, {color: colors.textPrimary}]}>
              Accept & Assign
            </Text>
            <Text
              style={[styles.modalText, {color: colors.textSecondary}]}>
              Accept this booking on behalf of your team. You can assign it to
              a specific individual now or later.
            </Text>
            <TextInput
              style={[
                styles.assignInput,
                {
                  backgroundColor: colors.gray100,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              placeholder="Worker name or ID (optional)"
              placeholderTextColor={colors.textTertiary}
              value={assignToWorker}
              onChangeText={setAssignToWorker}
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setAcceptModalVisible(false)}
                variant="ghost"
                size="md"
              />
              <Button
                title="Accept Booking"
                onPress={handleAcceptOnBehalf}
                variant="primary"
                size="md"
                isLoading={actionLoading === acceptingBookingId}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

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
  assignedWorker: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  amountColumn: {
    alignItems: 'flex-end',
  },
  amountText: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  commissionText: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
  },
  commissionBreakdown: {
    backgroundColor: Colors.light.gray100,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  commissionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  commissionLabel: {
    fontSize: FontSize.bodySmall,
  },
  commissionValue: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  commissionTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  commissionTotalLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
  commissionTotalValue: {
    fontSize: FontSize.h5,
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
  providerEarnings: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
  },
  earningsLabel: {
    fontSize: FontSize.bodySmall,
  },
  earningsValue: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.bold as any,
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
  historyEarnings: {
    backgroundColor: Colors.light.gray100,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  earningRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  earningLabel: {
    fontSize: FontSize.bodySmall,
  },
  earningValue: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  ratingText: {
    fontSize: FontSize.bodySmall,
    marginLeft: Spacing.xs,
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
    alignItems: 'center',
  },
  acceptIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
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
    textAlign: 'center',
  },
  assignInput: {
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    fontSize: FontSize.body,
    width: '100%',
    marginBottom: Spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
});

export default ProviderBookingsScreen;
