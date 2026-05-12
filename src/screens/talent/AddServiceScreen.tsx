/**
 * WorkersCorner - AddServiceScreen (Talent)
 * Form to create a new service with cascading taxonomy dropdowns,
 * price type segmented control, rate input, and availability toggle
 */

import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors, ClassificationColors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Classification, PriceType} from '@constants/classifications';
import {useStore} from '@stores/useStore';
import serviceApi, {CreateServiceData} from '@services/serviceApi';
import taxonomyApi from '@services/taxonomyApi';
import {getDurationLabel} from '@hooks/useLocation';
import Button from '@components/common/Button';
import Input from '@components/common/Input';
import Dropdown, {DropdownOption} from '@components/common/Dropdown';
import LoadingSpinner from '@components/common/LoadingSpinner';

const PRICE_TYPE_OPTIONS: {value: PriceType; label: string; icon: string}[] = [
  {value: PriceType.HOURLY, label: 'Hourly', icon: 'clock-outline'},
  {value: PriceType.DAILY, label: 'Daily', icon: 'calendar-today'},
  {value: PriceType.WEEKLY, label: 'Weekly', icon: 'calendar-week'},
  {value: PriceType.MONTHLY, label: 'Monthly', icon: 'calendar-month'},
];

const AddServiceScreen: React.FC = () => {
  const navigation = useNavigation();
  const colors = Colors.light;
  const user = useStore(state => state.user);
  const userClassification = user?.classification || Classification.PRIMARY;

  // Form state
  const [classification] = useState<Classification>(userClassification);
  const [industryTypeId, setIndustryTypeId] = useState<string | null>(null);
  const [professionSkillId, setProfessionSkillId] = useState<string | null>(null);
  const [priceType, setPriceType] = useState<PriceType>(PriceType.HOURLY);
  const [rate, setRate] = useState('');
  const [description, setDescription] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);

  // Dropdown data
  const [industryOptions, setIndustryOptions] = useState<DropdownOption[]>([]);
  const [professionOptions, setProfessionOptions] = useState<DropdownOption[]>([]);

  // Loading states
  const [isLoadingIndustries, setIsLoadingIndustries] = useState(false);
  const [isLoadingProfessions, setIsLoadingProfessions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Success state
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdServiceName, setCreatedServiceName] = useState('');

  // Load industries on mount based on user's classification
  useEffect(() => {
    const loadIndustries = async () => {
      setIsLoadingIndustries(true);
      try {
        const industries = await taxonomyApi.getIndustryTypes(classification);
        setIndustryOptions(industries.map(i => ({label: i.name, value: i.id})));
      } catch {
        Alert.alert('Error', 'Failed to load industry types');
      } finally {
        setIsLoadingIndustries(false);
      }
    };
    loadIndustries();
  }, [classification]);

  // Load professions when industry changes
  useEffect(() => {
    if (!industryTypeId) {
      setProfessionOptions([]);
      return;
    }
    const loadProfessions = async () => {
      setIsLoadingProfessions(true);
      try {
        const professions = await taxonomyApi.getProfessionSkills(industryTypeId);
        setProfessionOptions(professions.map(p => ({label: p.name, value: p.id})));
      } catch {
        Alert.alert('Error', 'Failed to load professions');
      } finally {
        setIsLoadingProfessions(false);
      }
    };
    loadProfessions();
  }, [industryTypeId]);

  // Clear profession when industry changes
  useEffect(() => {
    setProfessionSkillId(null);
  }, [industryTypeId]);

  // Get selected labels
  const selectedIndustry = industryOptions.find(o => o.value === industryTypeId);
  const selectedProfession = professionOptions.find(
    o => o.value === professionSkillId,
  );

  // Classification display
  const classificationColor = ClassificationColors[classification];
  const classificationLabel = classification.charAt(0) + classification.slice(1).toLowerCase();

  // Duration label based on price type
  const durationLabel = getDurationLabel(priceType);

  // Validation
  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!industryTypeId) {
      newErrors.industry = 'Please select an industry type';
    }
    if (!professionSkillId) {
      newErrors.profession = 'Please select a profession/skill';
    }
    if (!rate.trim()) {
      newErrors.rate = 'Please enter a rate';
    } else if (isNaN(parseFloat(rate)) || parseFloat(rate) <= 0) {
      newErrors.rate = 'Rate must be a positive number';
    } else if (parseFloat(rate) < 1) {
      newErrors.rate = 'Minimum rate is $1';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [industryTypeId, professionSkillId, rate]);

  // Submit handler
  const handleSubmit = useCallback(async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const data: CreateServiceData = {
        taxonomyId: professionSkillId!,
        priceType,
        rate: parseFloat(rate),
        description: description.trim() || undefined,
        isAvailable,
      };

      await serviceApi.createService(data);

      setCreatedServiceName(selectedProfession?.label || '');
      setIsSuccess(true);
    } catch (error: any) {
      console.error('[AddService] Create failed:', error);
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to create service. Please try again.';
      Alert.alert('Error', message);
    } finally {
      setIsSubmitting(false);
    }
  }, [
    validate,
    professionSkillId,
    priceType,
    rate,
    description,
    isAvailable,
    selectedProfession,
  ]);

  // Add another service
  const handleAddAnother = useCallback(() => {
    setIndustryTypeId(null);
    setProfessionSkillId(null);
    setRate('');
    setDescription('');
    setIsAvailable(true);
    setErrors({});
    setIsSuccess(false);
    setCreatedServiceName('');
  }, []);

  // Go to dashboard
  const handleGoToDashboard = useCallback(() => {
    navigation.navigate('Dashboard' as never);
  }, [navigation]);

  // ============================
  // Success State
  // ============================
  if (isSuccess) {
    return (
      <View
        style={[styles.container, styles.centerContent, {backgroundColor: colors.background}]}>
        <View style={[styles.successIcon, {backgroundColor: colors.successLight}]}>
          <Icon name="check-circle" size={64} color={colors.success} />
        </View>
        <Text style={[styles.successTitle, {color: colors.textPrimary}]}>
          Service Created!
        </Text>
        <Text style={[styles.successSub, {color: colors.textSecondary}]}>
          Your {createdServiceName} service is now live and available for bookings.
        </Text>
        <View style={styles.successButtons}>
          <Button
            title="Add Another Service"
            variant="outline"
            size="md"
            onPress={handleAddAnother}
            style={{width: '100%'}}
          />
          <Button
            title="Go to Dashboard"
            variant="primary"
            size="md"
            onPress={handleGoToDashboard}
            style={{width: '100%', marginTop: Spacing.md}}
          />
        </View>
      </View>
    );
  }

  // ============================
  // Form State
  // ============================
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: colors.surface}]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}>
          <Icon name="arrow-left" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, {color: colors.textPrimary}]}>
          Add Service
        </Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Instructions */}
        <View style={styles.instructions}>
          <Icon
            name="information-outline"
            size={18}
            color={colors.textTertiary}
          />
          <Text style={[styles.instructionsText, {color: colors.textTertiary}]}>
            Create a service offering for customers to discover and book. Your
            classification determines which industries are available.
          </Text>
        </View>

        {/* Classification (pre-filled, disabled) */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, {color: colors.textPrimary}]}>
            Classification
          </Text>
          <View
            style={[
              styles.classificationBox,
              {backgroundColor: classificationColor + '15', borderColor: classificationColor + '40'},
            ]}>
            <View
              style={[
                styles.classDot,
                {backgroundColor: classificationColor},
              ]}
            />
            <Text style={[styles.classText, {color: classificationColor}]}>
              {classificationLabel}
            </Text>
            <Text style={[styles.classLocked, {color: colors.textTertiary}]}>
              (Locked to your profile)
            </Text>
          </View>
        </View>

        {/* Industry Type Dropdown */}
        <View style={styles.section}>
          <Dropdown
            label="Industry Type *"
            placeholder="Select industry"
            options={industryOptions}
            selectedValue={industryTypeId || undefined}
            onSelect={option => setIndustryTypeId(option.value)}
            error={errors.industry}
            loading={isLoadingIndustries}
          />
        </View>

        {/* Profession/Skill Dropdown */}
        <View style={styles.section}>
          <Dropdown
            label="Profession / Skill *"
            placeholder="Select profession"
            options={professionOptions}
            selectedValue={professionSkillId || undefined}
            onSelect={option => setProfessionSkillId(option.value)}
            error={errors.profession}
            loading={isLoadingProfessions}
            disabled={!industryTypeId}
          />
        </View>

        {/* Price Type Segmented Control */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, {color: colors.textPrimary}]}>
            Price Type *
          </Text>
          <View style={styles.priceTypeGrid}>
            {PRICE_TYPE_OPTIONS.map(option => {
              const isSelected = priceType === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.priceTypeChip,
                    {
                      borderColor: isSelected
                        ? colors.primary
                        : colors.border,
                      backgroundColor: isSelected
                        ? colors.primary + '15'
                        : colors.surface,
                    },
                  ]}
                  onPress={() => setPriceType(option.value)}>
                  <Icon
                    name={option.icon}
                    size={20}
                    color={isSelected ? colors.primary : colors.textTertiary}
                  />
                  <Text
                    style={[
                      styles.priceTypeText,
                      {
                        color: isSelected
                          ? colors.primary
                          : colors.textSecondary,
                      },
                    ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Rate Input */}
        <View style={styles.section}>
          <Input
            label={`Rate ($) *`}
            placeholder="Enter your rate"
            keyboardType="decimal-pad"
            value={rate}
            onChangeText={setRate}
            error={errors.rate}
            leftIcon={
              <Text style={[styles.dollarSign, {color: colors.textTertiary}]}>
                $
              </Text>
            }
            helperText={`Minimum $1 per ${priceType.toLowerCase()}`}
          />
        </View>

        {/* Duration Label (dynamic) */}
        <View style={styles.section}>
          <Text style={[styles.durationLabel, {color: colors.textSecondary}]}>
            <Icon name="information-outline" size={14} color={colors.info} />{' '}
            Customers will book in {durationLabel.toLowerCase()} increments
          </Text>
        </View>

        {/* Description (optional) */}
        <View style={styles.section}>
          <Input
            label="Description (optional)"
            placeholder="Describe your service, experience, specialties..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={{height: 100}}
          />
        </View>

        {/* Availability Toggle */}
        <View style={[styles.section, styles.availabilitySection]}>
          <View style={styles.availabilityRow}>
            <View style={styles.availabilityInfo}>
              <Text
                style={[
                  styles.availabilityTitle,
                  {color: colors.textPrimary},
                ]}>
                Available for Bookings
              </Text>
              <Text
                style={[
                  styles.availabilitySub,
                  {color: colors.textTertiary},
                ]}>
                Toggle off to temporarily hide this service
              </Text>
            </View>
            <Switch
              value={isAvailable}
              onValueChange={setIsAvailable}
              trackColor={{
                false: colors.gray300,
                true: colors.success,
              }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Submit Button */}
        <Button
          title="Create Service"
          size="lg"
          isLoading={isSubmitting}
          onPress={handleSubmit}
          style={styles.submitBtn}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
  },
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: 50,
    paddingBottom: Spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Spacing.radiusMd,
  },
  headerTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
  },
  // Scroll
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  instructions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    backgroundColor: Colors.light.infoLight,
    marginBottom: Spacing.lg,
  },
  instructionsText: {
    flex: 1,
    fontSize: FontSize.bodySmall,
    lineHeight: 18,
  },
  // Section
  section: {
    marginBottom: Spacing.lg,
  },
  sectionLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.sm,
  },
  // Classification
  classificationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    gap: Spacing.sm,
  },
  classDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  classText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  classLocked: {
    fontSize: FontSize.bodySmall,
    marginLeft: 'auto',
  },
  // Price Type
  priceTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  priceTypeChip: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    gap: Spacing.sm,
  },
  priceTypeText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  // Rate
  dollarSign: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  // Duration
  durationLabel: {
    fontSize: FontSize.bodySmall,
    fontStyle: 'italic',
  },
  // Availability
  availabilitySection: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  availabilityInfo: {
    flex: 1,
  },
  availabilityTitle: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
  },
  availabilitySub: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  // Submit
  submitBtn: {
    marginTop: Spacing.xl,
  },
  // Success
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  successTitle: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.sm,
  },
  successSub: {
    fontSize: FontSize.body,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  successButtons: {
    width: '100%',
    paddingHorizontal: Spacing.lg,
  },
});

export default AddServiceScreen;
