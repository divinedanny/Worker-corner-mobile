/**
 * WorkersCorner - Error State Component
 * Retry button, helpful messages, and error recovery UI
 * Sprint 6: Used across all screens for error handling
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
  Linking,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {COLORS} from '@constants/colors';
import {SPACING} from '@constants/spacing';
import {TYPOGRAPHY} from '@constants/typography';

export interface ErrorStateProps {
  /** Error title/heading */
  title?: string;
  /** Human-readable error description */
  message?: string;
  /** Original error for logging/debugging */
  error?: Error | string;
  /** Retry callback - if omitted, no retry button shown */
  onRetry?: () => void;
  /** Contact support callback - if omitted, uses default support URL */
  onContactSupport?: () => void;
  /** Custom style for container */
  style?: ViewStyle;
  /** Error code for display */
  errorCode?: string;
  /** Icon name from MaterialCommunityIcons */
  icon?: string;
  /** Whether this is a network-specific error */
  isNetworkError?: boolean;
  /** Test ID for testing */
  testID?: string;
}

/**
 * Reusable Error State component
 * Provides user-friendly error display with retry and support options
 *
 * @example
 * <ErrorState
 *   title="Failed to load services"
 *   message="We couldn't fetch nearby services. Please check your connection and try again."
 *   error={error}
 *   onRetry={fetchServices}
 * />
 */
export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  error,
  onRetry,
  onContactSupport,
  style,
  errorCode,
  icon = 'alert-circle-outline',
  isNetworkError = false,
  testID = 'error-state',
}) => {
  const handleContactSupport = () => {
    if (onContactSupport) {
      onContactSupport();
    } else {
      const supportUrl = 'https://workerscorner.com/support';
      Linking.openURL(supportUrl);
    }
  };

  const displayIcon = isNetworkError ? 'wifi-off' : icon;
  const displayTitle = isNetworkError ? 'No connection' : title;
  const displayMessage = isNetworkError
    ? 'Please check your internet connection and try again.'
    : message;

  return (
    <View style={[styles.container, style]} testID={testID}>
      <View style={styles.iconContainer}>
        <Icon
          name={displayIcon}
          size={64}
          color={isNetworkError ? COLORS.warning : COLORS.error}
        />
      </View>

      <Text style={styles.title} testID={`${testID}-title`}>
        {displayTitle}
      </Text>

      <Text style={styles.message} testID={`${testID}-message`}>
        {displayMessage}
      </Text>

      {errorCode && (
        <View style={styles.codeContainer}>
          <Text style={styles.codeLabel}>Error Code:</Text>
          <Text style={styles.codeValue}>{errorCode}</Text>
        </View>
      )}

      {__DEV__ && error && (
        <View style={styles.debugContainer}>
          <Text style={styles.debugLabel}>Debug Info:</Text>
          <Text style={styles.debugText}>
            {typeof error === 'string' ? error : error.message}
          </Text>
        </View>
      )}

      <View style={styles.actionsContainer}>
        {onRetry && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={onRetry}
            activeOpacity={0.8}
            testID={`${testID}-retry`}>
            <Icon name="refresh" size={18} color={COLORS.white} />
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.supportButton}
          onPress={handleContactSupport}
          activeOpacity={0.8}
          testID={`${testID}-support`}>
          <Icon
            name="headset"
            size={16}
            color={COLORS.primary}
          />
          <Text style={styles.supportButtonText}>Contact Support</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ============================
// Preset Error States
// ============================

/**
 * Network connection error with retry
 */
export const NetworkError: React.FC<{
  onRetry: () => void;
}> = ({onRetry}) => (
  <ErrorState
    isNetworkError
    title="No connection"
    message="Please check your internet connection and try again."
    onRetry={onRetry}
  />
);

/**
 * Generic load error with retry
 */
export const LoadError: React.FC<{
  resourceName?: string;
  onRetry: () => void;
  error?: Error;
}> = ({resourceName = 'data', onRetry, error}) => (
  <ErrorState
    title={`Failed to load ${resourceName}`}
    message={`We couldn't load the ${resourceName}. Please try again.`}
    error={error}
    onRetry={onRetry}
  />
);

/**
 * Submit/action error with retry
 */
export const ActionError: React.FC<{
  actionName?: string;
  onRetry: () => void;
}> = ({actionName = 'complete this action', onRetry}) => (
  <ErrorState
    icon="close-circle-outline"
    title="Action failed"
    message={`We couldn't ${actionName}. Please try again.`}
    onRetry={onRetry}
  />
);

/**
 * Auth/session expired error
 */
export const SessionExpiredError: React.FC<{
  onLogin?: () => void;
}> = ({onLogin}) => (
  <ErrorState
    icon="lock-outline"
    title="Session expired"
    message="Your session has expired. Please log in again."
    errorCode="AUTH_001"
    onRetry={onLogin}
  />
);

// ============================
// Inline Error (small, for forms/lists)
// ============================

export interface InlineErrorProps {
  message: string;
  onRetry?: () => void;
  style?: ViewStyle;
}

export const InlineError: React.FC<InlineErrorProps> = ({
  message,
  onRetry,
  style,
}) => (
  <View style={[styles.inlineContainer, style]}>
    <Icon name="alert-circle" size={16} color={COLORS.error} />
    <Text style={styles.inlineText}>{message}</Text>
    {onRetry && (
      <TouchableOpacity onPress={onRetry} activeOpacity={0.8}>
        <Text style={styles.inlineRetry}>Retry</Text>
      </TouchableOpacity>
    )}
  </View>
);

// ============================
// Toast Error (dismissible)
// ============================

export interface ToastErrorProps {
  message: string;
  onDismiss?: () => void;
  duration?: number;
}

export const ToastError: React.FC<ToastErrorProps> = ({
  message,
  onDismiss,
}) => (
  <View style={styles.toastContainer}>
    <Icon name="alert-circle" size={20} color={COLORS.white} />
    <Text style={styles.toastText}>{message}</Text>
    {onDismiss && (
      <TouchableOpacity onPress={onDismiss} style={styles.toastDismiss}>
        <Icon name="close" size={16} color={COLORS.white} />
      </TouchableOpacity>
    )}
  </View>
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
    opacity: 0.8,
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
  codeContainer: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.small,
    borderRadius: 8,
    marginBottom: SPACING.medium,
  },
  codeLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  codeValue: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  debugContainer: {
    backgroundColor: COLORS.surface,
    padding: SPACING.medium,
    borderRadius: 8,
    marginBottom: SPACING.medium,
    width: '100%',
  },
  debugLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: SPACING.small,
  },
  debugText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  actionsContainer: {
    width: '100%',
    alignItems: 'center',
    gap: SPACING.medium,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.large,
    paddingVertical: SPACING.medium,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
    minWidth: 160,
    justifyContent: 'center',
  },
  retryButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.white,
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
    paddingVertical: SPACING.small,
  },
  supportButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
  },
  // Inline styles
  inlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.medium,
    backgroundColor: COLORS.errorLight,
    borderRadius: 8,
    gap: SPACING.small,
  },
  inlineText: {
    ...TYPOGRAPHY.body,
    color: COLORS.error,
    flex: 1,
  },
  inlineRetry: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
  },
  // Toast styles
  toastContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error,
    padding: SPACING.medium,
    borderRadius: 12,
    marginHorizontal: SPACING.medium,
    marginTop: SPACING.small,
    gap: SPACING.small,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  toastText: {
    ...TYPOGRAPHY.body,
    color: COLORS.white,
    flex: 1,
  },
  toastDismiss: {
    padding: 4,
  },
});

export default ErrorState;
