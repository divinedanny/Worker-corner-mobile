/**
 * WorkersCorner - Avatar Component
 * User avatar with fallback to initials
 */

import React from 'react';
import {View, Text, StyleSheet, Image, TouchableOpacity} from 'react-native';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {getInitials} from '@utils/helpers';

interface AvatarProps {
  firstName?: string;
  lastName?: string;
  uri?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  borderColor?: string;
  onPress?: () => void;
  isOnline?: boolean;
  style?: any;
}

const Avatar: React.FC<AvatarProps> = ({
  firstName = '',
  lastName = '',
  uri,
  size = 'md',
  borderColor,
  onPress,
  isOnline,
  style,
}) => {
  const colors = Colors.light;

  const sizeMap: Record<string, number> = {
    xs: 24,
    sm: 36,
    md: 48,
    lg: 64,
    xl: 80,
    xxl: 120,
  };

  const fontSizeMap: Record<string, number> = {
    xs: 10,
    sm: 14,
    md: 18,
    lg: 24,
    xl: 30,
    xxl: 42,
  };

  const onlineIndicatorSizeMap: Record<string, number> = {
    xs: 6,
    sm: 8,
    md: 12,
    lg: 14,
    xl: 16,
    xxl: 20,
  };

  const avatarSize = sizeMap[size] || 48;
  const fontSize = fontSizeMap[size] || 18;
  const onlineSize = onlineIndicatorSizeMap[size] || 12;
  const initials = getInitials(firstName, lastName);

  // Deterministic background color based on initials
  const bgColors = [
    colors.primary,
    colors.secondary,
    '#059669',
    '#7C3AED',
    '#DC2626',
    '#D97706',
  ];
  const bgColorIndex = initials
    ? initials.charCodeAt(0) % bgColors.length
    : 0;
  const bgColor = bgColors[bgColorIndex];

  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.container,
        {
          width: avatarSize,
          height: avatarSize,
          borderRadius: avatarSize / 2,
          borderWidth: borderColor ? 2 : 0,
          borderColor: borderColor || 'transparent',
        },
        style,
      ]}>
      {uri ? (
        <Image
          source={{uri}}
          style={[
            styles.image,
            {
              width: avatarSize,
              height: avatarSize,
              borderRadius: avatarSize / 2,
            },
          ]}
          resizeMode="cover"
        />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              width: avatarSize,
              height: avatarSize,
              borderRadius: avatarSize / 2,
              backgroundColor: bgColor,
            },
          ]}>
          <Text style={[styles.initials, {fontSize, color: '#FFF'}]}>
            {initials || '?'}
          </Text>
        </View>
      )}

      {isOnline !== undefined && (
        <View
          style={[
            styles.onlineIndicator,
            {
              width: onlineSize,
              height: onlineSize,
              borderRadius: onlineSize / 2,
              backgroundColor: isOnline ? colors.success : colors.gray400,
              borderWidth: 2,
              borderColor: colors.background,
              right: size === 'xs' || size === 'sm' ? 0 : 2,
              bottom: size === 'xs' || size === 'sm' ? 0 : 2,
            },
          ]}
        />
      )}
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    overflow: 'hidden',
  },
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    fontWeight: '700',
  },
  onlineIndicator: {
    position: 'absolute',
  },
});

export default Avatar;
