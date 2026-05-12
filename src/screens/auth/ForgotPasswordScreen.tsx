/**
 * WorkersCorner - ForgotPasswordScreen
 * Request password reset link via email
 */

import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList} from '@types';
import {useAuth} from '@hooks/useAuth';
import Input from '@components/common/Input';
import Button from '@components/common/Button';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {required, email as emailValidator} from '@utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

const ForgotPasswordScreen: React.FC<Props> = ({navigation}) => {
  const colors = Colors.light;
  const {forgotPassword, isLoading, error, clearError} = useAuth();

  const [email, setEmail] = useState('');
  const [validationError, setValidationError] = useState('');
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = useCallback(async () => {
    clearError();
    setValidationError('');
    setIsSent(false);

    const requiredError = required(email, 'Email');
    if (requiredError) {
      setValidationError(requiredError);
      return;
    }

    const emailError = emailValidator(email);
    if (emailError) {
      setValidationError(emailError);
      return;
    }

    try {
      await forgotPassword(email.trim());
      setIsSent(true);
    } catch {
      // Error handled by hook
    }
  }, [email, forgotPassword, clearError]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, {backgroundColor: colors.background}]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, {color: colors.textPrimary}]}>
            Reset Password
          </Text>
          <Text style={[styles.subtitle, {color: colors.textSecondary}]}>
            Enter your email and we'll send you a link to reset your password
          </Text>
        </View>

        {/* Success State */}
        {isSent ? (
          <View
            style={[
              styles.successContainer,
              {backgroundColor: colors.successLight},
            ]}>
            <Text style={[styles.successIcon]}>✉️</Text>
            <Text style={[styles.successTitle, {color: colors.textPrimary}]}>
              Check your email
            </Text>
            <Text
              style={[styles.successText, {color: colors.textSecondary}]}>
              We've sent a password reset link to {email}
            </Text>
            <Button
              title="Back to Login"
              variant="outline"
              onPress={() => navigation.navigate('Login')}
              style={styles.backBtn}
            />
          </View>
        ) : (
          /* Form */
          <View style={styles.form}>
            {error && (
              <View
                style={[
                  styles.errorBanner,
                  {backgroundColor: colors.errorLight},
                ]}>
                <Text style={[styles.errorBannerText, {color: colors.error}]}>
                  {error}
                </Text>
              </View>
            )}

            <Input
              label="Email"
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon="email-outline"
              value={email}
              onChangeText={text => {
                setEmail(text.trim());
                setValidationError('');
              }}
              error={validationError}
              autoComplete="email"
              textContentType="emailAddress"
            />

            <Button
              title="Send Reset Link"
              onPress={handleSubmit}
              isLoading={isLoading}
            />
          </View>
        )}

        {/* Footer */}
        <TouchableOpacity
          style={styles.footer}
          onPress={() => navigation.navigate('Login')}>
          <Text style={[styles.footerText, {color: colors.primary}]}>
            ← Back to Login
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  header: {
    marginBottom: Spacing.xxl,
  },
  title: {
    fontSize: FontSize.h2,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: FontSize.bodyLarge,
  },
  form: {
    width: '100%',
  },
  errorBanner: {
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    fontSize: FontSize.body,
    textAlign: 'center',
  },
  successContainer: {
    alignItems: 'center',
    padding: Spacing.xxl,
    borderRadius: Spacing.radiusLg,
  },
  successIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  successTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xs,
  },
  successText: {
    fontSize: FontSize.body,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  backBtn: {
    width: '100%',
  },
  footer: {
    marginTop: Spacing.xxxl,
    alignItems: 'center',
  },
  footerText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
});

export default ForgotPasswordScreen;
