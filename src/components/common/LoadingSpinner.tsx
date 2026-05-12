/**
 * WorkersCorner - LoadingSpinner Component
 * Full-screen loader, inline loader, skeleton screens
 */

import React from 'react';
import {
  View,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  Text,
  Dimensions,
} from 'react-native';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize} from '@constants/typography';

type SpinnerSize = 'small' | 'medium' | 'large';
type SpinnerVariant = 'default' | 'fullScreen' | 'overlay' | 'inline';

interface LoadingSpinnerProps {
  variant?: SpinnerVariant;
  size?: SpinnerSize;
  message?: string;
  style?: ViewStyle;
  color?: string;
  backgroundColor?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  variant = 'default',
  size = 'large',
  message,
  style,
  color,
  backgroundColor,
}) => {
  const colors = Colors.light;
  const spinnerColor = color || colors.primary;
  const indicatorSize = size === 'small' ? 24 : size === 'medium' ? 32 : 'large';

  if (variant === 'fullScreen') {
    return (
      <View
        style={[
          styles.fullScreen,
          {backgroundColor: backgroundColor || colors.background},
          style,
        ]}>
        <ActivityIndicator size={indicatorSize} color={spinnerColor} />
        {message && (
          <Text style={[styles.message, {color: colors.textSecondary}]}>
            {message}
          </Text>
        )}
      </View>
    );
  }

  if (variant === 'overlay') {
    return (
      <View style={[styles.overlay, style]}>
        <View
          style={[
            styles.overlayContent,
            {backgroundColor: colors.surface},
          ]}>
          <ActivityIndicator size={indicatorSize} color={spinnerColor} />
          {message && (
            <Text style={[styles.message, {color: colors.textSecondary}]}>
              {message}
            </Text>
          )}
        </View>
      </View>
    );
  }

  if (variant === 'inline') {
    return (
      <View style={[styles.inline, style]}>
        <ActivityIndicator size={indicatorSize} color={spinnerColor} />
        {message && (
          <Text
            style={[
              styles.inlineMessage,
              {color: colors.textSecondary},
            ]}>
            {message}
          </Text>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.default, style]}>
      <ActivityIndicator size={indicatorSize} color={spinnerColor} />
      {message && (
        <Text style={[styles.message, {color: colors.textSecondary}]}>
          {message}
        </Text>
      )}
    </View>
  );
};

// ============================
// Skeleton Loading Components
// ============================

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = Spacing.radiusSm,
  style,
}) => {
  const colors = Colors.light;
  return (
    <View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.gray200,
        },
        style,
      ]}
    />
  );
};

export const SkeletonCard: React.FC<{style?: ViewStyle}> = ({style}) => {
  const colors = Colors.light;
  return (
    <View
      style={[
        styles.skeletonCard,
        {backgroundColor: colors.card},
        style,
      ]}>
      <Skeleton width={60} height={60} borderRadius={Spacing.radiusRound} />
      <View style={styles.skeletonTextContainer}>
        <Skeleton width="70%" height={16} borderRadius={Spacing.radiusSm} />
        <Skeleton width="50%" height={14} borderRadius={Spacing.radiusSm} />
        <Skeleton width="40%" height={14} borderRadius={Spacing.radiusSm} />
      </View>
    </View>
  );
};

export const SkeletonList: React.FC<{count?: number; style?: ViewStyle}> = ({
  count = 3,
  style,
}) => {
  return (
    <View style={style}>
      {Array.from({length: count}).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.light.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  overlayContent: {
    padding: Spacing.xxl,
    borderRadius: Spacing.radiusLg,
    alignItems: 'center',
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  default: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  message: {
    marginTop: Spacing.md,
    fontSize: FontSize.body,
    textAlign: 'center',
  },
  inlineMessage: {
    marginLeft: Spacing.sm,
    fontSize: FontSize.bodySmall,
  },
  skeleton: {
    overflow: 'hidden',
  },
  skeletonCard: {
    flexDirection: 'row',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.md,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  skeletonTextContainer: {
    flex: 1,
    marginLeft: Spacing.md,
    justifyContent: 'center',
    gap: Spacing.sm,
  },
});

export default LoadingSpinner;
