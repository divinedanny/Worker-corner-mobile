/**
 * WorkersCorner - ApprovalPendingCard Component
 * Large card for "Under Review" blocking state
 * Shows illustration, status, estimated time, contact support link
 * Used when vetting_status is PENDING
 */

import React, {useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Linking,
  AccessibilityInfo,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import VettingStatusBadge from './VettingStatusBadge';

interface ApprovalPendingCardProps {
  providerName?: string;
  estimatedHours?: number;
  onContactSupport?: () => void;
}

const ApprovalPendingCard: React.FC<ApprovalPendingCardProps> = ({
  providerName,
  estimatedHours = 48,
  onContactSupport,
}) => {
  const colors = Colors.light;

  // Entrance animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Announce for screen readers
    AccessibilityInfo.announceForAccessibility(
      'Your profile is under review. You will be notified once approved.',
    );
  }, [fadeAnim, slideAnim]);

  const handleContactSupport = () => {
    if (onContactSupport) {
      onContactSupport();
      return;
    }
    // Default: open email or phone
    Linking.openURL('mailto:support@workerscorner.co.zw').catch(() => {
      // Silently fail
    });
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {backgroundColor: colors.card},
        Shadows.lg,
        {
          opacity: fadeAnim,
          transform: [{translateY: slideAnim}],
        },
      ]}>
      {/* Icon with animated ring */}
      <View style={styles.iconContainer}>
        <View
          style={[
            styles.iconRing,
            {backgroundColor: colors.warning + '20'},
          ]}>
          <View
            style={[
              styles.iconCircle,
              {backgroundColor: colors.warning + '30'},
            ]}>
            <Icon
              name="clock-check-outline"
              size={48}
              color={colors.warning}
            />
          </View>
        </View>
      </View>

      {/* Status badge */}
      <VettingStatusBadge status="PENDING" />

      {/* Title */}
      <Text
        style={[styles.title, {color: colors.textPrimary}]}
        accessibilityRole="header">
        Profile Submitted
      </Text>

      {/* Description */}
      <Text
        style={[styles.description, {color: colors.textSecondary}]}>
        {providerName ? (
          <>
            Your profile has been submitted to{' '}
            <Text style={{fontWeight: FontWeight.semiBold as any}}>
              {providerName}
            </Text>{' '}
            for review.
          </>
        ) : (
          'Your profile has been submitted for review.'
        )}
      </Text>

      {/* Info card */}
      <View
        style={[
          styles.infoCard,
          {backgroundColor: colors.infoLight},
        ]}>
        <Icon name="information" size={20} color={colors.info} />
        <Text style={[styles.infoText, {color: colors.info}]}>
          Your profile is being reviewed by your assigned Provider. You'll be
          notified once approved. This usually takes{' '}
          {estimatedHours === 24
            ? '24 hours'
            : estimatedHours === 48
            ? '1-2 business days'
            : `${estimatedHours} hours`}
          .
        </Text>
      </View>

      {/* Estimated time */}
      <View style={styles.timeRow}>
        <Icon
          name="timer-sand"
          size={16}
          color={colors.textTertiary}
        />
        <Text style={[styles.timeText, {color: colors.textTertiary}]}>
          Estimated review time:{' '}
          <Text style={{fontWeight: FontWeight.medium as any}}>
            {estimatedHours === 24
              ? '24 hours'
              : estimatedHours === 48
              ? '1-2 business days'
              : `${estimatedHours} hours`}
          </Text>
        </Text>
      </View>

      {/* Contact support */}
      <TouchableOpacity
        style={styles.supportLink}
        onPress={handleContactSupport}
        accessibilityLabel="Contact support"
        accessibilityRole="link">
        <Icon
          name="headset"
          size={18}
          color={colors.primary}
        />
        <Text style={[styles.supportText, {color: colors.primary}]}>
          Contact Support
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: Spacing.xl,
    borderRadius: Spacing.radiusXl,
    padding: Spacing.xxl,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: Spacing.lg,
  },
  iconRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  description: {
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    width: '100%',
    marginBottom: Spacing.lg,
  },
  infoText: {
    flex: 1,
    fontSize: FontSize.bodySmall,
    lineHeight: 20,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  timeText: {
    fontSize: FontSize.bodySmall,
  },
  supportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  supportText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
});

export default ApprovalPendingCard;
