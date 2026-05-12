/**
 * WorkersCorner - VettingStatusBadge Component
 * Color-coded status badge with animated pulse for PENDING
 * Variants: small badge or large banner
 * Statuses: PENDING (yellow), APPROVED (green), REJECTED (red), INCOMPLETE (gray)
 */

import React, {useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ViewStyle,
  TextStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';

export type VettingStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'INCOMPLETE';

interface VettingStatusBadgeProps {
  status: VettingStatus;
  variant?: 'badge' | 'banner';
  style?: ViewStyle;
  textStyle?: TextStyle;
  showLabel?: boolean;
}

const StatusConfig: Record<
  VettingStatus,
  {
    color: string;
    bgColor: string;
    icon: string;
    label: string;
  }
> = {
  PENDING: {
    color: Colors.light.warning,
    bgColor: Colors.light.warningLight,
    icon: 'clock-outline',
    label: 'Under Review',
  },
  APPROVED: {
    color: Colors.light.success,
    bgColor: Colors.light.successLight,
    icon: 'check-circle-outline',
    label: 'Approved',
  },
  REJECTED: {
    color: Colors.light.error,
    bgColor: Colors.light.errorLight,
    icon: 'close-circle-outline',
    label: 'Not Approved',
  },
  INCOMPLETE: {
    color: Colors.light.gray500,
    bgColor: Colors.light.gray100,
    icon: 'alert-circle-outline',
    label: 'Incomplete',
  },
};

const VettingStatusBadge: React.FC<VettingStatusBadgeProps> = ({
  status,
  variant = 'badge',
  style,
  textStyle,
  showLabel = true,
}) => {
  const config = StatusConfig[status] || StatusConfig.INCOMPLETE;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Animated pulse for PENDING status
  useEffect(() => {
    if (status !== 'PENDING') return;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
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

    pulse.start();
    return () => pulse.stop();
  }, [status, pulseAnim]);

  if (variant === 'banner') {
    return (
      <View
        style={[
          styles.banner,
          {backgroundColor: config.bgColor, borderColor: config.color + '40'},
          style,
        ]}>
        <Animated.View
          style={[
            styles.bannerIcon,
            status === 'PENDING' && {transform: [{scale: pulseAnim}]},
          ]}>
          <Icon name={config.icon} size={28} color={config.color} />
        </Animated.View>
        <View style={styles.bannerTextContainer}>
          <Text
            style={[
              styles.bannerTitle,
              {color: config.color},
              textStyle,
            ]}>
            {config.label}
          </Text>
          {status === 'PENDING' && (
            <Text
              style={[
                styles.bannerSubtitle,
                {color: config.color + 'CC'},
              ]}>
              Your profile is being reviewed by your assigned provider
            </Text>
          )}
          {status === 'APPROVED' && (
            <Text
              style={[
                styles.bannerSubtitle,
                {color: config.color + 'CC'},
              ]}>
              You are approved to receive bookings
            </Text>
          )}
          {status === 'REJECTED' && (
            <Text
              style={[
                styles.bannerSubtitle,
                {color: config.color + 'CC'},
              ]}>
                Your application was not approved. You may select a different
                provider.
            </Text>
          )}
          {status === 'INCOMPLETE' && (
            <Text
              style={[
                styles.bannerSubtitle,
                {color: config.color + 'CC'},
              ]}>
              Please complete your profile to continue
            </Text>
          )}
        </View>
      </View>
    );
  }

  // Badge variant
  return (
    <View
      style={[
        styles.badge,
        {backgroundColor: config.bgColor},
        style,
      ]}>
      <Animated.View
        style={[
          status === 'PENDING' && {transform: [{scale: pulseAnim}]},
        ]}>
        <Icon name={config.icon} size={14} color={config.color} />
      </Animated.View>
      {showLabel && (
        <Text
          style={[
            styles.badgeText,
            {color: config.color},
            textStyle,
          ]}>
          {config.label}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Spacing.radiusRound,
  },
  badgeText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold as any,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  bannerIcon: {
    marginTop: Spacing.xxs,
  },
  bannerTextContainer: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  bannerSubtitle: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
    lineHeight: 20,
  },
});

export default VettingStatusBadge;
