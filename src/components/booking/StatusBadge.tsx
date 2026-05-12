/**
 * WorkersCorner - StatusBadge Component
 * Colored badge for booking statuses, vetting status, payment status, movement status
 */

import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {
  BookingStatus,
  VettingStatus,
  PaymentStatus,
  MovementStatus,
} from '@constants/classifications';
import {StatusColors} from '@constants/colors';

interface StatusBadgeProps {
  status: string;
  type?: 'booking' | 'vetting' | 'payment' | 'movement' | 'general';
  size?: 'sm' | 'md';
}

const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  type = 'booking',
  size = 'md',
}) => {
  const colors = Colors.light;

  const getStatusColor = (): string => {
    // Map status to colors
    switch (status) {
      // Booking statuses
      case BookingStatus.PENDING_ACCEPTANCE:
        return StatusColors.PENDING;
      case BookingStatus.ACCEPTED:
        return StatusColors.ON_THE_MOVE;
      case BookingStatus.ON_THE_MOVE:
        return StatusColors.ON_THE_MOVE;
      case BookingStatus.ARRIVED:
        return StatusColors.ARRIVED;
      case BookingStatus.IN_PROGRESS:
        return StatusColors.IN_PROGRESS;
      case BookingStatus.COMPLETED:
        return StatusColors.COMPLETED;
      case BookingStatus.CANCELLED:
        return StatusColors.CANCELLED;
      case BookingStatus.DISPUTED:
        return StatusColors.REJECTED;

      // Vetting statuses
      case VettingStatus.PENDING:
        return StatusColors.PENDING;
      case VettingStatus.APPROVED:
        return StatusColors.APPROVED;
      case VettingStatus.REJECTED:
        return StatusColors.REJECTED;
      case VettingStatus.NOT_SUBMITTED:
        return colors.gray500;

      // Payment statuses
      case PaymentStatus.AWAITING_PAYMENT:
        return StatusColors.PENDING;
      case PaymentStatus.PAID:
        return StatusColors.PAID;
      case PaymentStatus.FAILED:
        return StatusColors.REJECTED;
      case PaymentStatus.REFUNDED:
        return colors.info;

      // Movement statuses
      case MovementStatus.NOT_STARTED:
        return colors.gray500;
      case MovementStatus.ON_THE_MOVE:
        return StatusColors.ON_THE_MOVE;
      case MovementStatus.ARRIVED:
        return StatusColors.ARRIVED;

      // Default
      default:
        return colors.gray500;
    }
  };

  const getStatusBgColor = (color: string): string => {
    return color + '20'; // 20 = ~12% opacity
  };

  const getStatusLabel = (): string => {
    // Human-readable labels
    const labels: Record<string, string> = {
      PENDING_ACCEPTANCE: 'Pending',
      ACCEPTED: 'Accepted',
      ON_THE_MOVE: 'On the Move',
      ARRIVED: 'Arrived',
      IN_PROGRESS: 'In Progress',
      COMPLETED: 'Completed',
      CANCELLED: 'Cancelled',
      DISPUTED: 'Disputed',
      PENDING: 'Pending',
      APPROVED: 'Approved',
      REJECTED: 'Rejected',
      NOT_SUBMITTED: 'Not Submitted',
      AWAITING_PAYMENT: 'Awaiting Payment',
      PAID: 'Paid',
      FAILED: 'Failed',
      REFUNDED: 'Refunded',
      NOT_STARTED: 'Not Started',
    };
    return labels[status] || status;
  };

  const statusColor = getStatusColor();
  const bgColor = getStatusBgColor(statusColor);
  const label = getStatusLabel();

  const paddingVertical = size === 'sm' ? Spacing.xxs : Spacing.xs;
  const paddingHorizontal = size === 'sm' ? Spacing.sm : Spacing.md;
  const fontSize = size === 'sm' ? FontSize.caption : FontSize.bodySmall;
  const borderRadius = size === 'sm' ? Spacing.radiusSm : Spacing.radiusMd;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bgColor,
          borderRadius,
          paddingVertical,
          paddingHorizontal,
        },
      ]}>
      <Text
        style={[
          styles.text,
          {
            color: statusColor,
            fontSize,
          },
        ]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: FontWeight.semiBold as any,
  },
});

export default StatusBadge;
