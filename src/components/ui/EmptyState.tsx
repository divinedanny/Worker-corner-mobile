/**
 * WorkersCorner - Empty State Component
 * Friendly illustration + CTA for empty data scenarios
 * Sprint 6: Used across all list screens
 */

import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ViewStyle} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {COLORS} from '@constants/colors';
import {SPACING} from '@constants/spacing';
import {TYPOGRAPHY} from '@constants/typography';

export interface EmptyStateProps {
  /** Icon name from MaterialCommunityIcons */
  icon?: string;
  /** Primary heading text */
  title: string;
  /** Secondary description text */
  message: string;
  /** CTA button text (if omitted, no button shown) */
  actionLabel?: string;
  /** Callback when CTA pressed */
  onAction?: () => void;
  /** Custom style for container */
  style?: ViewStyle;
  /** Icon size */
  iconSize?: number;
  /** Icon color */
  iconColor?: string;
  /** Test ID for testing */
  testID?: string;
}

/**
 * Reusable Empty State component
 * Displays a friendly empty state with icon, title, message, and optional CTA
 *
 * @example
 * <EmptyState
 *   icon="magnify"
 *   title="No results found"
 *   message="Try adjusting your search or filters"
 *   actionLabel="Clear Filters"
 *   onAction={clearFilters}
 * />
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox-outline',
  title,
  message,
  actionLabel,
  onAction,
  style,
  iconSize = 80,
  iconColor = COLORS.textSecondary,
  testID = 'empty-state',
}) => {
  return (
    <View style={[styles.container, style]} testID={testID}>
      <View style={styles.iconContainer}>
        <Icon name={icon} size={iconSize} color={iconColor} />
      </View>

      <Text style={styles.title} testID={`${testID}-title`}>
        {title}
      </Text>

      <Text style={styles.message} testID={`${testID}-message`}>
        {message}
      </Text>

      {actionLabel && onAction && (
        <TouchableOpacity
          style={styles.button}
          onPress={onAction}
          activeOpacity={0.8}
          testID={`${testID}-action`}>
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// ============================
// Preset Empty States
// ============================

export const EmptySearchResults: React.FC<{
  onClearFilters?: () => void;
}> = ({onClearFilters}) => (
  <EmptyState
    icon="magnify-close"
    title="No services found"
    message="Try adjusting your search terms or filters to find what you're looking for."
    actionLabel="Clear Filters"
    onAction={onClearFilters}
  />
);

export const EmptyBookings: React.FC<{
  onBrowseServices?: () => void;
  isTalent?: boolean;
}> = ({onBrowseServices, isTalent = false}) => (
  <EmptyState
    icon="calendar-blank"
    title={isTalent ? 'No bookings yet' : 'No bookings yet'}
    message={
      isTalent
        ? 'When customers book your services, they will appear here.'
        : "You haven't made any bookings yet. Find a service and make your first booking!"
    }
    actionLabel={isTalent ? undefined : 'Browse Services'}
    onAction={isTalent ? undefined : onBrowseServices}
  />
);

export const EmptyChat: React.FC<{
  onStartChat?: () => void;
}> = ({onStartChat}) => (
  <EmptyState
    icon="message-text-outline"
    title="No messages yet"
    message="Your conversations with service providers will appear here."
    actionLabel="Start a Chat"
    onAction={onStartChat}
  />
);

export const EmptyNotifications: React.FC = () => (
  <EmptyState
    icon="bell-off-outline"
    title="No notifications"
    message="You're all caught up! Notifications about your bookings will appear here."
  />
);

export const EmptyServices: React.FC<{
  onAddService?: () => void;
}> = ({onAddService}) => (
  <EmptyState
    icon="briefcase-outline"
    title="No services listed"
    message="Add your first service to start receiving bookings from customers."
    actionLabel="Add Service"
    onAction={onAddService}
  />
);

export const EmptyProviderIndividuals: React.FC = () => (
  <EmptyState
    icon="account-group-outline"
    title="No individuals yet"
    message="Individual workers who register under your provider will appear here."
  />
);

export const EmptyEarnings: React.FC = () => (
  <EmptyState
    icon="cash-remove"
    title="No earnings yet"
    message="Your earnings will appear here once you complete bookings."
  />
);

export const EmptyFavorites: React.FC<{
  onBrowse?: () => void;
}> = ({onBrowse}) => (
  <EmptyState
    icon="heart-outline"
    title="No favorites yet"
    message="Save services you like to find them quickly later."
    actionLabel="Browse Services"
    onAction={onBrowse}
  />
);

// ============================
// Styles
// ============================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.large * 2,
  },
  iconContainer: {
    marginBottom: SPACING.large,
    opacity: 0.6,
  },
  title: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.small,
  },
  message: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.large,
    lineHeight: 22,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.large,
    paddingVertical: SPACING.medium,
    borderRadius: 12,
    minWidth: 160,
    alignItems: 'center',
  },
  buttonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.white,
  },
});

export default EmptyState;
