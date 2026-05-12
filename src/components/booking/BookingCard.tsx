/**
 * WorkersCorner - BookingCard Component
 * Displays booking summary with status, service, provider, and action buttons
 */

import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Booking} from '@types';
import {BookingStatus} from '@constants/classifications';
import StatusBadge from './StatusBadge';
import Avatar from '@components/common/Avatar';
import {
  formatDate,
  formatTime,
  formatCurrency,
  formatDuration,
} from '@utils/helpers';

interface BookingCardProps {
  booking: Booking;
  variant?: 'customer' | 'worker' | 'compact';
  onPress?: (booking: Booking) => void;
  onAccept?: (bookingId: string) => void;
  onReject?: (bookingId: string) => void;
  onCancel?: (bookingId: string) => void;
  onComplete?: (bookingId: string) => void;
  onMoveStatus?: (bookingId: string, status: string) => void;
  onChat?: (bookingId: string) => void;
  onPay?: (bookingId: string) => void;
  style?: any;
}

const BookingCard: React.FC<BookingCardProps> = ({
  booking,
  variant = 'customer',
  onPress,
  onAccept,
  onReject,
  onCancel,
  onComplete,
  onMoveStatus,
  onChat,
  onPay,
  style,
}) => {
  const colors = Colors.light;
  const isCompact = variant === 'compact';
  const isWorker = variant === 'worker';

  const canAccept =
    isWorker && booking.status === BookingStatus.PENDING_ACCEPTANCE;
  const canCancel =
    !isWorker &&
    [BookingStatus.PENDING_ACCEPTANCE, BookingStatus.ACCEPTED].includes(
      booking.status,
    );
  const canComplete =
    isWorker && booking.status === BookingStatus.IN_PROGRESS;
  const canUpdateMovement =
    isWorker &&
    [BookingStatus.ACCEPTED, BookingStatus.ON_THE_MOVE].includes(
      booking.status,
    );
  const canPay =
    !isWorker && booking.paymentStatus === 'AWAITING_PAYMENT';

  const CardWrapper = onPress ? TouchableOpacity : View;
  const otherPerson = isWorker ? booking.service?.owner : null; // Customer info from service

  return (
    <CardWrapper
      activeOpacity={0.9}
      onPress={() => onPress?.(booking)}
      style={[
        styles.card,
        {backgroundColor: colors.card},
        Shadows.md,
        style,
      ]}>
      {/* Header: Status and Date */}
      <View style={styles.header}>
        <StatusBadge status={booking.status} />
        <Text style={[styles.date, {color: colors.textTertiary}]}>
          {formatDate(booking.createdAt)}
        </Text>
      </View>

      {/* Service Info */}
      <View style={styles.serviceRow}>
        <Avatar
          firstName={booking.service?.taxonomy?.professionSkill}
          lastName=""
          size="sm"
        />
        <View style={styles.serviceInfo}>
          <Text
            style={[styles.serviceName, {color: colors.textPrimary}]}
            numberOfLines={1}>
            {booking.service?.taxonomy?.professionSkill || 'Service'}
          </Text>
          <Text
            style={[styles.serviceMeta, {color: colors.textSecondary}]}
            numberOfLines={1}>
            {booking.service?.taxonomy?.industryType} -{' '}
            {booking.service?.priceType}
          </Text>
        </View>
      </View>

      {/* Details Row */}
      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Icon name="clock-outline" size={16} color={colors.gray400} />
          <Text style={[styles.detailText, {color: colors.textSecondary}]}>
            {formatDuration(booking.duration)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Icon name="cash" size={16} color={colors.gray400} />
          <Text style={[styles.detailText, {color: colors.textSecondary}]}>
            {formatCurrency(booking.totalAmount)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Icon name="map-marker-outline" size={16} color={colors.gray400} />
          <Text
            style={[styles.detailText, {color: colors.textSecondary}]}
            numberOfLines={1}>
            {booking.locationCoords?.address || 'Location set'}
          </Text>
        </View>
      </View>

      {/* Worker/Customer Info (non-compact) */}
      {!isCompact && (
        <View style={styles.personRow}>
          <Avatar
            firstName={
              isWorker
                ? booking.service?.owner?.firstName
                : booking.workerId
                ? 'Worker'
                : 'Unassigned'
            }
            lastName={
              isWorker ? booking.service?.owner?.lastName || '' : ''
            }
            size="xs"
          />
          <Text style={[styles.personName, {color: colors.textSecondary}]}>
            {isWorker
              ? `${booking.service?.owner?.firstName || ''} ${
                  booking.service?.owner?.lastName || ''
                }`
              : booking.workerId
              ? 'Worker assigned'
              : 'Looking for worker...'}
          </Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        {canAccept && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.acceptBtn,
                {backgroundColor: colors.success},
              ]}
              onPress={() => onAccept?.(booking.id)}>
              <Icon name="check" size={16} color="#FFF" />
              <Text style={styles.actionBtnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.rejectBtn,
                {backgroundColor: colors.error},
              ]}
              onPress={() => onReject?.(booking.id)}>
              <Icon name="close" size={16} color="#FFF" />
              <Text style={styles.actionBtnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}

        {canUpdateMovement && (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              styles.movementBtn,
              {backgroundColor: colors.info},
            ]}
            onPress={() =>
              onMoveStatus?.(
                booking.id,
                booking.movementStatus === 'ON_THE_MOVE'
                  ? 'ARRIVED'
                  : 'ON_THE_MOVE',
              )
            }>
            <Icon
              name={
                booking.movementStatus === 'ON_THE_MOVE'
                  ? 'map-marker-check'
                  : 'truck-delivery'
              }
              size={16}
              color="#FFF"
            />
            <Text style={styles.actionBtnText}>
              {booking.movementStatus === 'ON_THE_MOVE'
                ? 'Mark Arrived'
                : 'Start Moving'}
            </Text>
          </TouchableOpacity>
        )}

        {canComplete && (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              styles.completeBtn,
              {backgroundColor: colors.success},
            ]}
            onPress={() => onComplete?.(booking.id)}>
            <Icon name="check-circle" size={16} color="#FFF" />
            <Text style={styles.actionBtnText}>Complete Job</Text>
          </TouchableOpacity>
        )}

        {canPay && (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              styles.payBtn,
              {backgroundColor: colors.primary},
            ]}
            onPress={() => onPay?.(booking.id)}>
            <Icon name="credit-card" size={16} color="#FFF" />
            <Text style={styles.actionBtnText}>Pay Now</Text>
          </TouchableOpacity>
        )}

        {canCancel && (
          <TouchableOpacity
            style={[styles.cancelLink]}
            onPress={() => onCancel?.(booking.id)}>
            <Text style={[styles.cancelText, {color: colors.error}]}>
              Cancel Booking
            </Text>
          </TouchableOpacity>
        )}

        {/* Chat button */}
        {onChat && (
          <TouchableOpacity
            style={styles.chatBtn}
            onPress={() => onChat?.(booking.id)}>
            <Icon name="message-text-outline" size={18} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>
    </CardWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  date: {
    fontSize: FontSize.bodySmall,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  serviceInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  serviceName: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  serviceMeta: {
    fontSize: FontSize.bodySmall,
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  detailText: {
    fontSize: FontSize.bodySmall,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  personName: {
    fontSize: FontSize.bodySmall,
    marginLeft: Spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flex: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.radiusMd,
    gap: Spacing.xs,
  },
  acceptBtn: {
    flex: 1,
  },
  rejectBtn: {
    flex: 1,
  },
  movementBtn: {
    flex: 1,
  },
  completeBtn: {
    flex: 1,
  },
  payBtn: {
    flex: 1,
  },
  actionBtnText: {
    color: '#FFF',
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
  cancelLink: {
    paddingVertical: Spacing.sm,
  },
  cancelText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
    textDecorationLine: 'underline',
  },
  chatBtn: {
    marginLeft: 'auto',
    padding: Spacing.sm,
  },
});

export default BookingCard;
