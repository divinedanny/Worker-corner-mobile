/**
 * WorkersCorner - LoginScreen
 * Email/password login with navigation to register and forgot password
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
import LoadingSpinner from '@components/common/LoadingSpinner';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {validateLogin} from '@utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

const LoginScreen: React.FC<Props> = ({navigation}) => {
  const colors = Colors.light;
  const {login, isLoading, error, clearError} = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  const handleLogin = useCallback(async () => {
    clearError();
    setValidationErrors({});

    const {isValid, errors} = validateLogin(email, password);
    if (!isValid) {
      const fieldErrors: Record<string, string> = {};
      errors.forEach(e => {
        fieldErrors[e.field] = e.message;
      });
      setValidationErrors(fieldErrors);
      return;
    }

    try {
      await login({email, password});
      // Navigation handled by RootNavigator based on auth state
    } catch {
      // Error handled by useAuth hook
    }
  }, [email, password, login, clearError]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, {backgroundColor: colors.background}]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.logo, {color: colors.primary}]}>
            WorkersCorner
          </Text>
          <Text style={[styles.title, {color: colors.textPrimary}]}>
            Welcome Back
          </Text>
          <Text style={[styles.subtitle, {color: colors.textSecondary}]}>
            Sign in to continue
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {error && (
            <View style={[styles.errorBanner, {backgroundColor: colors.errorLight}]}>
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
              setValidationErrors(prev => ({...prev, email: ''}));
            }}
            error={validationErrors.email}
            autoComplete="email"
            textContentType="emailAddress"
          />

          <Input
            label="Password"
            placeholder="Enter your password"
            secureTextEntry
            leftIcon="lock-outline"
            value={password}
            onChangeText={text => {
              setPassword(text);
              setValidationErrors(prev => ({...prev, password: ''}));
            }}
            error={validationErrors.password}
            autoComplete="password"
            textContentType="password"
          />

          <TouchableOpacity
            style={styles.forgotLink}
            onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={[styles.forgotText, {color: colors.primary}]}>
              Forgot Password?
            </Text>
          </TouchableOpacity>

          <Button
            title="Sign In"
            onPress={handleLogin}
            isLoading={isLoading}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, {color: colors.textSecondary}]}>
            Don't have an account?{' '}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={[styles.footerLink, {color: colors.primary}]}>
              Sign Up
            </Text>
          </TouchableOpacity>
        </View>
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
    alignItems: 'center',
    marginBottom: Spacing.xxxl,
  },
  logo: {
    fontSize: 32,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.md,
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
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.lg,
  },
  forgotText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.xxxl,
  },
  footerText: {
    fontSize: FontSize.body,
  },
  footerLink: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
});

export default LoginScreen;
