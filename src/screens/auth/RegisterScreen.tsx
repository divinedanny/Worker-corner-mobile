/**
 * WorkersCorner - RegisterScreen
 * THE MOST IMPORTANT SCREEN
 * Dynamic registration with cascading dropdowns and conditional role logic
 * - Classification -> Industry Type -> Profession/Skills
 * - Role auto-set based on classification (Primary=Individual, Secondary/Tertiary=Provider)
 * - Dynamic label: "Profession" vs "Skills"
 */

import React, {useState, useCallback, useEffect} from 'react';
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
import {AuthStackParamList, RegisterInput, DropdownOption} from '@types';
import {useAuth} from '@hooks/useAuth';
import Input from '@components/common/Input';
import Button from '@components/common/Button';
import ClassificationDropdown from '@components/registration/ClassificationDropdown';
import IndustryTypeDropdown from '@components/registration/IndustryTypeDropdown';
import ProfessionSkillDropdown from '@components/registration/ProfessionSkillDropdown';
import RoleSelector from '@components/registration/RoleSelector';
import {useApi} from '@hooks/useApi';
import taxonomyApi from '@services/taxonomyApi';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Classification, UserRole} from '@constants/classifications';
import {validateRegistration} from '@utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  classification: Classification | null;
  industryTypeId: string | null;
  professionSkillId: string | null;
  role: UserRole | null;
}

const RegisterScreen: React.FC<Props> = ({navigation}) => {
  const colors = Colors.light;
  const {register, isLoading, error, clearError} = useAuth();

  const [form, setForm] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    classification: null,
    industryTypeId: null,
    professionSkillId: null,
    role: null,
  });

  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Cascading dropdown options
  const [industryOptions, setIndustryOptions] = useState<DropdownOption[]>([]);
  const [professionOptions, setProfessionOptions] = useState<DropdownOption[]>([]);
  const [loadingIndustries, setLoadingIndustries] = useState(false);
  const [loadingProfessions, setLoadingProfessions] = useState(false);

  // Fetch industry types when classification changes
  useEffect(() => {
    if (!form.classification) {
      setIndustryOptions([]);
      setProfessionOptions([]);
      setForm(prev => ({
        ...prev,
        industryTypeId: null,
        professionSkillId: null,
      }));
      return;
    }

    const fetchIndustries = async () => {
      setLoadingIndustries(true);
      try {
        const industries = await taxonomyApi.getIndustryTypes(form.classification!);
        setIndustryOptions(
          industries.map(i => ({
            label: i.name,
            value: i.id,
            ...i,
          })),
        );
        // Reset downstream selections
        setForm(prev => ({
          ...prev,
          industryTypeId: null,
          professionSkillId: null,
        }));
        setProfessionOptions([]);
      } catch {
        // Error handled silently
      } finally {
        setLoadingIndustries(false);
      }
    };

    fetchIndustries();
  }, [form.classification]);

  // Fetch profession/skills when industry type changes
  useEffect(() => {
    if (!form.industryTypeId) {
      setProfessionOptions([]);
      setForm(prev => ({...prev, professionSkillId: null}));
      return;
    }

    const fetchProfessions = async () => {
      setLoadingProfessions(true);
      try {
        const professions = await taxonomyApi.getProfessionSkills(
          form.industryTypeId!,
        );
        setProfessionOptions(
          professions.map(p => ({
            label: p.name,
            value: p.id,
            ...p,
          })),
        );
        setForm(prev => ({...prev, professionSkillId: null}));
      } catch {
        // Error handled silently
      } finally {
        setLoadingProfessions(false);
      }
    };

    fetchProfessions();
  }, [form.industryTypeId]);

  const updateField = useCallback(
    (field: keyof FormData, value: any) => {
      setForm(prev => ({...prev, [field]: value}));
      setValidationErrors(prev => ({...prev, [field]: ''}));
    },
    [],
  );

  const handleClassificationSelect = useCallback(
    (classification: Classification) => {
      updateField('classification', classification);
      // Reset downstream
      updateField('industryTypeId', null);
      updateField('professionSkillId', null);
    },
    [updateField],
  );

  const handleIndustrySelect = useCallback(
    (industryTypeId: string) => {
      updateField('industryTypeId', industryTypeId);
      updateField('professionSkillId', null);
    },
    [updateField],
  );

  const handleProfessionSelect = useCallback(
    (professionSkillId: string) => {
      updateField('professionSkillId', professionSkillId);
    },
    [updateField],
  );

  const handleRoleSelect = useCallback(
    (role: UserRole) => {
      updateField('role', role);
    },
    [updateField],
  );

  const handleRegister = useCallback(async () => {
    clearError();
    setValidationErrors({});

    const {isValid, errors} = validateRegistration(
      form.firstName,
      form.lastName,
      form.email,
      form.phone,
      form.password,
      form.classification || '',
      form.industryTypeId || '',
      form.professionSkillId || '',
    );

    if (!isValid) {
      const fieldErrors: Record<string, string> = {};
      errors.forEach(e => {
        fieldErrors[e.field] = e.message;
      });
      setValidationErrors(fieldErrors);
      return;
    }

    // Additional check for role
    if (!form.role) {
      setValidationErrors(prev => ({
        ...prev,
        role: 'Please select a role',
      }));
      return;
    }

    try {
      const registerData: RegisterInput = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
        classification: form.classification!,
        industryTypeId: form.industryTypeId!,
        professionSkillId: form.professionSkillId!,
      };

      await register(registerData);
      // Navigation handled by RootNavigator based on auth state + role
    } catch {
      // Error handled by useAuth hook
    }
  }, [form, register, clearError]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, {backgroundColor: colors.background}]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, {color: colors.textPrimary}]}>
            Create Account
          </Text>
          <Text style={[styles.subtitle, {color: colors.textSecondary}]}>
            Join WorkersCorner to find work or hire talent
          </Text>
        </View>

        {/* Form */}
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

          {/* Personal Info Section */}
          <Text
            style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            Personal Information
          </Text>

          <View style={styles.row}>
            <View style={styles.half}>
              <Input
                label="First Name"
                placeholder="John"
                autoCapitalize="words"
                value={form.firstName}
                onChangeText={text => updateField('firstName', text)}
                error={validationErrors.firstName}
                containerStyle={styles.noMargin}
              />
            </View>
            <View style={styles.half}>
              <Input
                label="Last Name"
                placeholder="Doe"
                autoCapitalize="words"
                value={form.lastName}
                onChangeText={text => updateField('lastName', text)}
                error={validationErrors.lastName}
                containerStyle={styles.noMargin}
              />
            </View>
          </View>

          <Input
            label="Email"
            placeholder="john@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon="email-outline"
            value={form.email}
            onChangeText={text => updateField('email', text)}
            error={validationErrors.email}
            autoComplete="email"
            textContentType="emailAddress"
          />

          <Input
            label="Phone Number"
            placeholder="+263712345678"
            keyboardType="phone-pad"
            leftIcon="phone-outline"
            value={form.phone}
            onChangeText={text => updateField('phone', text)}
            error={validationErrors.phone}
            autoComplete="tel"
            textContentType="telephoneNumber"
            helperText="Format: +263XXXXXXXXX"
          />

          <Input
            label="Password"
            placeholder="Min 8 characters"
            secureTextEntry
            leftIcon="lock-outline"
            value={form.password}
            onChangeText={text => updateField('password', text)}
            error={validationErrors.password}
            helperText="Must contain uppercase, lowercase, and a number"
          />

          {/* Service Category Section */}
          <Text
            style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            Service Category
          </Text>

          {/* Classification Dropdown */}
          <ClassificationDropdown
            selectedValue={form.classification}
            onSelect={handleClassificationSelect}
            error={validationErrors.classification}
          />

          {/* Industry Type Dropdown (cascades from classification) */}
          <IndustryTypeDropdown
            options={industryOptions}
            selectedValue={form.industryTypeId}
            onSelect={handleIndustrySelect}
            error={validationErrors.industryTypeId}
            disabled={!form.classification}
            loading={loadingIndustries}
            classification={form.classification}
          />

          {/* Profession/Skills Dropdown (cascades from industry) */}
          <ProfessionSkillDropdown
            options={professionOptions}
            selectedValue={form.professionSkillId}
            onSelect={handleProfessionSelect}
            error={validationErrors.professionSkillId}
            disabled={!form.industryTypeId}
            loading={loadingProfessions}
            classification={form.classification}
            industryTypeId={form.industryTypeId}
          />

          {/* Role Selection (conditional on classification) */}
          <RoleSelector
            classification={form.classification}
            selectedRole={form.role}
            onSelect={handleRoleSelect}
            error={validationErrors.role}
          />

          {/* Classification explanation */}
          {form.classification && (
            <View
              style={[
                styles.infoBox,
                {backgroundColor: colors.infoLight},
              ]}>
              <Text style={[styles.infoText, {color: colors.info}]}>
                {form.classification === Classification.PRIMARY &&
                  'Primary classification is for domestic services. You will be registered as an Individual worker.'}
                {form.classification === Classification.SECONDARY &&
                  'Secondary classification covers professional trades. You must register as a Provider.'}
                {form.classification === Classification.TERTIARY &&
                  'Tertiary classification is for executive-level services. You must register as a Provider.'}
              </Text>
            </View>
          )}

          <View style={styles.submitBtn}>
            <Button
              title="Create Account"
              onPress={handleRegister}
              isLoading={isLoading}
              size="lg"
            />
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, {color: colors.textSecondary}]}>
            Already have an account?{' '}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={[styles.footerLink, {color: colors.primary}]}>
              Sign In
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
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
    marginTop: Spacing.xl,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  half: {
    flex: 1,
  },
  noMargin: {
    marginBottom: 0,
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
  infoBox: {
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    marginBottom: Spacing.lg,
  },
  infoText: {
    fontSize: FontSize.bodySmall,
  },
  submitBtn: {
    marginTop: Spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.xxxl,
    marginBottom: Spacing.xl,
  },
  footerText: {
    fontSize: FontSize.body,
  },
  footerLink: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
});

export default RegisterScreen;
