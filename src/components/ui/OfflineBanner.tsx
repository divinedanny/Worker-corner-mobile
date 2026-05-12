/**
 * WorkersCorner - Offline Banner
 * Shows when network connection is lost
 * Sprint 6: Provides offline state awareness
 */

import React from 'react';
import {View, Text, StyleSheet, Animated} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {COLORS} from '@constants/colors';
import {SPACING} from '@constants/spacing';
import {TYPOGRAPHY} from '@constants/typography';

interface OfflineBannerProps {
  /** Custom message to display */
  message?: string;
  /** Whether attempting to reconnect */
  isReconnecting?: boolean;
}

/**
 * Offline Banner - appears at top of screen when network is lost
 */
export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  message = 'No internet connection',
  isReconnecting = false,
}) => {
  const translateY = React.useRef(new Animated.Value(-50)).current;

  React.useEffect(() => {
    Animated.timing(translateY, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();

    return () => {
      translateY.setValue(-50);
    };
  }, [translateY]);

  return (
    <Animated.View
      style={[
        styles.container,
        {transform: [{translateY}]},
      ]}>
      <Icon name="wifi-off" size={16} color={COLORS.white} />
      <Text style={styles.text}>
        {isReconnecting ? 'Reconnecting...' : message}
      </Text>
      {isReconnecting && (
        <View style={styles.spinner} />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.warning,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.small,
    zIndex: 9999,
    gap: SPACING.small,
  },
  text: {
    ...TYPOGRAPHY.caption,
    color: COLORS.white,
    fontWeight: '600',
  },
  spinner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.white,
    borderTopColor: 'transparent',
    // Note: In production, use an ActivityIndicator instead
  },
});

export default OfflineBanner;
