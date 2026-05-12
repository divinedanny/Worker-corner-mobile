/**
 * WorkersCorner - ErrorBoundary Component
 * Catches JavaScript errors and displays fallback UI
 */

import React, {Component, ReactNode} from 'react';
import {View, Text, StyleSheet, ScrollView, TouchableOpacity} from 'react-native';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import Button from './Button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {hasError: false, error: null, errorInfo: null};
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {hasError: true, error};
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.setState({errorInfo});
    this.props.onError?.(error, errorInfo);

    // In production, send to error tracking service (Sentry, etc.)
    if (!__DEV__) {
      console.error('[ErrorBoundary]', error, errorInfo);
    }
  }

  handleRetry = (): void => {
    this.setState({hasError: false, error: null, errorInfo: null});
  };

  render(): ReactNode {
    const {hasError, error, errorInfo} = this.state;
    const colors = Colors.light;

    if (hasError) {
      // Custom fallback
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={[styles.container, {backgroundColor: colors.background}]}>
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>⚠️</Text>
          </View>
          <Text style={[styles.title, {color: colors.textPrimary}]}>
            Something went wrong
          </Text>
          <Text style={[styles.subtitle, {color: colors.textSecondary}]}>
            We apologize for the inconvenience. Please try again.
          </Text>

          {__DEV__ && error && (
            <ScrollView
              style={[
                styles.errorContainer,
                {backgroundColor: colors.gray100},
              ]}>
              <Text
                style={[styles.errorText, {color: colors.error}]}
                selectable>
                {error.toString()}
              </Text>
              {errorInfo && (
                <Text
                  style={[styles.stackTrace, {color: colors.gray600}]}
                  selectable>
                  {errorInfo.componentStack}
                </Text>
              )}
            </ScrollView>
          )}

          <View style={styles.buttonContainer}>
            <Button title="Try Again" onPress={this.handleRetry} />
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  iconContainer: {
    marginBottom: Spacing.lg,
  },
  icon: {
    fontSize: 64,
  },
  title: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.body,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  errorContainer: {
    width: '100%',
    maxHeight: 250,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorText: {
    fontSize: FontSize.bodySmall,
    marginBottom: Spacing.sm,
  },
  stackTrace: {
    fontSize: FontSize.caption,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  buttonContainer: {
    width: '100%',
  },
});

// ============================
// Error Card for inline errors
// ============================

interface ErrorCardProps {
  message: string;
  onRetry?: () => void;
  style?: any;
}

export const ErrorCard: React.FC<ErrorCardProps> = ({
  message,
  onRetry,
  style,
}) => {
  const colors = Colors.light;

  return (
    <View
      style={[
        styles.errorCard,
        {backgroundColor: colors.errorLight},
        style,
      ]}>
      <Text style={[styles.errorCardIcon, {color: colors.error}]}>!</Text>
      <Text style={[styles.errorCardText, {color: colors.error}]}>
        {message}
      </Text>
      {onRetry && (
        <TouchableOpacity onPress={onRetry}>
          <Text style={[styles.retryText, {color: colors.primary}]}>
            Retry
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const errorCardStyles = StyleSheet.create({
  // ...merged into main styles below
});

// Merge the errorCard styles
Object.assign(styles, {
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    marginVertical: Spacing.sm,
  },
  errorCardIcon: {
    fontSize: 18,
    fontWeight: '700' as any,
    marginRight: Spacing.sm,
    width: 24,
    height: 24,
    textAlign: 'center',
    lineHeight: 24,
    borderRadius: 12,
    overflow: 'hidden',
  },
  errorCardText: {
    flex: 1,
    fontSize: FontSize.body,
  },
  retryText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
    marginLeft: Spacing.md,
  },
});

export default ErrorBoundary;
