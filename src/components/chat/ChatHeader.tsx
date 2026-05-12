/**
 * WorkersCorner - ChatHeader Component
 * Chat screen header with participant avatar, name, online status,
 * classification badge, and menu button
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Classification} from '@constants/classifications';
import Avatar from '@components/common/Avatar';

interface ChatHeaderProps {
  participantName: string;
  participantAvatar?: string;
  isOnline?: boolean;
  lastSeen?: string;
  classification?: Classification | null;
  onBack: () => void;
  onMenuPress?: () => void;
  isConnected?: boolean;
}

const classificationLabel: Record<string, string> = {
  PRIMARY: 'Primary',
  SECONDARY: 'Secondary',
  TERTIARY: 'Tertiary',
};

const classificationColors: Record<string, {bg: string; text: string}> = {
  PRIMARY: {bg: '#DCFCE7', text: '#166534'},
  SECONDARY: {bg: '#DBEAFE', text: '#1E40AF'},
  TERTIARY: {bg: '#F3E8FF', text: '#6B21A8'},
};

const ChatHeader: React.FC<ChatHeaderProps> = ({
  participantName,
  participantAvatar,
  isOnline = false,
  lastSeen,
  classification,
  onBack,
  onMenuPress,
  isConnected = true,
}) => {
  const colors = Colors.light;
  const statusText = isOnline
    ? 'Online'
    : lastSeen
    ? `Last seen ${lastSeen}`
    : 'Offline';

  const classBadge = classification
    ? classificationColors[classification] || classificationColors.PRIMARY
    : null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}>
      {/* Back button */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={onBack}
        hitSlop={{top: 10, right: 10, bottom: 10, left: 10}}>
        <Icon name="arrow-left" size={24} color={colors.textPrimary} />
      </TouchableOpacity>

      {/* Avatar */}
      <View style={styles.avatarContainer}>
        <Avatar
          firstName={participantName.split(' ')[0] || 'U'}
          lastName={participantName.split(' ')[1] || ''}
          uri={participantAvatar}
          size="md"
        />
        {/* Online indicator */}
        {isOnline && (
          <View
            style={[
              styles.onlineIndicator,
              {backgroundColor: colors.success, borderColor: colors.surface},
            ]}
          />
        )}
        {/* Connection status dot */}
        {!isConnected && (
          <View
            style={[
              styles.connectionDot,
              {backgroundColor: colors.error, borderColor: colors.surface},
            ]}
          />
        )}
      </View>

      {/* Name and status */}
      <View style={styles.infoContainer}>
        <Text
          style={[styles.participantName, {color: colors.textPrimary}]}
          numberOfLines={1}>
          {participantName}
        </Text>
        <View style={styles.statusRow}>
          <Text
            style={[
              styles.statusText,
              {
                color: isOnline ? colors.success : colors.textTertiary,
              },
            ]}>
            {statusText}
          </Text>
          {/* Socket connection indicator */}
          {!isConnected && (
            <Text
              style={[styles.offlineText, {color: colors.error}]}>
              Reconnecting...
            </Text>
          )}
        </View>
      </View>

      {/* Classification badge */}
      {classBadge && (
        <View
          style={[
            styles.badge,
            {backgroundColor: classBadge.bg},
          ]}>
          <Text style={[styles.badgeText, {color: classBadge.text}]}>
            {classificationLabel[classification!] || classification}
          </Text>
        </View>
      )}

      {/* Menu button */}
      <TouchableOpacity
        style={styles.menuButton}
        onPress={onMenuPress}
        hitSlop={{top: 10, right: 10, bottom: 10, left: 10}}>
        <Icon
          name="dots-vertical"
          size={22}
          color={colors.textSecondary}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'ios' ? 50 : Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    minHeight: 60,
  },
  backButton: {
    padding: Spacing.xs,
    marginRight: Spacing.sm,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: Spacing.md,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  connectionDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  participantName: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 1,
  },
  statusText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
  offlineText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium as any,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Spacing.radiusSm,
    marginHorizontal: Spacing.sm,
  },
  badgeText: {
    fontSize: FontSize.overline,
    fontWeight: FontWeight.semiBold as any,
  },
  menuButton: {
    padding: Spacing.xs,
  },
});

export default ChatHeader;
