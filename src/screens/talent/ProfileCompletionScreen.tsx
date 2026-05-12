/**
 * WorkersCorner - ProfileCompletionScreen (ENHANCED)
 * FULL-SCREEN BLOCKER - Cannot be dismissed
 * 3-step wizard: Personal Details -> Document Upload -> Review & Submit
 * After submission: Shows PENDING status with ApprovalPendingCard
 * Blocking Logic: RootNavigator checks profile_complete and vetting_status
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
  Alert,
  Modal,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import Input from '@components/common/Input';
import Button from '@components/common/Button';
import DocumentUploader from '@components/documents/DocumentUploader';
import CertificationList from '@components/documents/CertificationList';
import ApprovalPendingCard from '@components/vetting/ApprovalPendingCard';
import {validateProfileCompletion, required, minLength} from '@utils/validation';
import {completeProfile} from '@services/userApi';
import {VettingStatus, DocumentFile} from '@types';

type WizardStep = 1 | 2 | 3;

const ProfileCompletionScreen: React.FC = () => {
  const colors = Colors.light;
  const user = useStore(state => state.user);
  const updateUser = useStore(state => state.updateUser);

  // Form state
  const [step, setStep] = useState<WizardStep>(1);
  const [bio, setBio] = useState(user?.bio || '');
  const [address, setAddress] = useState(user?.address || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [identityDocument, setIdentityDocument] =
    useState<DocumentFile | null>(null);
  const [certifications, setCertifications] = useState<DocumentFile[]>([]);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Animation
  const slideAnim = useState(new Animated.Value(0))[0];

  // ---- Validation ----
  const validateStep = useCallback(
    (currentStep: WizardStep): boolean => {
      setValidationErrors({});
      const errors: Record<string, string> = {};

      if (currentStep === 1) {
        if (!bio || bio.trim().length < 50) {
          errors.bio =
            bio.trim().length === 0
              ? 'Bio is required'
              : 'Bio must be at least 50 characters';
        }
        if (!address || address.trim().length < 10) {
          errors.address =
            address.trim().length === 0
              ? 'Address is required'
              : 'Please enter a complete address (min 10 chars)';
        }
        if (!phone || phone.trim().length < 8) {
          errors.phone = phone.trim().length === 0
            ? 'Phone number is required'
            : 'Please enter a valid phone number';
        }
      }

      if (currentStep === 2) {
        if (!identityDocument) {
          errors.identityDocument = 'Identity document is required';
        }
      }

      setValidationErrors(errors);
      return Object.keys(errors).length === 0;
    },
    [bio, address, phone, identityDocument],
  );

  // ---- Navigation ----
  const goToStep = useCallback(
    (nextStep: WizardStep) => {
      if (nextStep > step && !validateStep(step)) return;

      Animated.timing(slideAnim, {
        toValue: -30,
        duration: 150,
        useNativeDriver: true,
      }).start(() => {
        setStep(nextStep);
        slideAnim.setValue(30);
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }).start();
      });
    },
    [step, validateStep, slideAnim],
  );

  // ---- Submit ----
  const handleSubmit = useCallback(async () => {
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('bio', bio);
      formData.append('address', address);
      formData.append('phone', phone);

      if (identityDocument) {
        formData.append('identityDocument', {
          uri: identityDocument.uri,
          name: identityDocument.name,
          type: identityDocument.type,
        } as any);
      }

      certifications.forEach((cert, index) => {
        formData.append(`certifications[${index}]`, {
          uri: cert.uri,
          name: cert.name,
          type: cert.type,
        } as any);
      });

      await completeProfile(formData);

      updateUser({
        bio,
        address,
        phone,
        profileComplete: true,
        vettingStatus: VettingStatus.PENDING,
      });

      setShowConfirmation(true);
    } catch (error: any) {
      Alert.alert(
        'Submission Failed',
        error?.message || 'Failed to submit profile. Please try again.',
        [{text: 'Retry', onPress: () => handleSubmit()}, {text: 'OK'}],
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [bio, address, phone, identityDocument, certifications, updateUser]);

  const confirmSubmit = useCallback(() => {
    setShowConfirmation(false);
    setIsSubmitted(true);
  }, []);

  // ---- Phone validation helper ----
  const formatPhone = (text: string) => {
    // Allow only digits, +, and spaces
    const cleaned = text.replace(/[^+0-9\s]/g, '');
    setPhone(cleaned);
    setValidationErrors(prev => ({...prev, phone: ''}));
  };

  // ---- Progress indicator ----
  const renderProgress = () => (
    <View style={styles.progressContainer}>
      {[1, 2, 3].map((s, index) => (
        <React.Fragment key={s}>
          {index > 0 && (
            <View
              style={[
                styles.progressLine,
                {
                  backgroundColor:
                    step >= s ? colors.success : colors.border,
                },
              ]}
            />
          )}
          <View style={styles.progressStep}>
            <View
              style={[
                styles.progressDot,
                {
                  backgroundColor:
                    step > s
                      ? colors.success
                      : step === s
                      ? colors.primary
                      : colors.border,
                },
              ]}>
              {step > s ? (
                <Icon name="check" size={12} color="#FFF" />
              ) : (
                <Text
                  style={[
                    styles.progressNumber,
                    {
                      color: step >= s ? '#FFF' : colors.gray400,
                    },
                  ]}>
                  {s}
                </Text>
              )}
            </View>
            <Text
              style={[
                styles.progressLabel,
                {
                  color:
                    step >= s ? colors.textPrimary : colors.textTertiary,
                },
              ]}>
              {s === 1 ? 'Details' : s === 2 ? 'Documents' : 'Review'}
            </Text>
          </View>
        </React.Fragment>
      ))}
    </View>
  );

  // ---- Step 1: Personal Details ----
  const renderStep1 = () => (
    <Animated.View style={{transform: [{translateX: slideAnim}]}}>
      <Text style={[styles.stepTitle, {color: colors.textPrimary}]}>
        Personal Details
      </Text>
      <Text style={[styles.stepDesc, {color: colors.textTertiary}]}>
        Tell us about yourself so customers can know who they're hiring.
      </Text>

      <Input
        label="Bio"
        placeholder="Describe your experience, skills, and what makes you stand out..."
        value={bio}
        onChangeText={text => {
          setBio(text);
          setValidationErrors(prev => ({...prev, bio: ''}));
        }}
        error={validationErrors.bio}
        isTextArea
        helperText={`${bio.length}/500 characters minimum. Describe your expertise and experience.`}
        maxLength={500}
      />

      <Input
        label="Full Address"
        placeholder="Street address, city, landmark..."
        value={address}
        onChangeText={text => {
          setAddress(text);
          setValidationErrors(prev => ({...prev, address: ''}));
        }}
        error={validationErrors.address}
        isTextArea
        helperText="Include street, city, and nearby landmark"
        leftIcon="map-marker"
      />

      <Input
        label="Phone Number"
        placeholder="+263..."
        value={phone}
        onChangeText={formatPhone}
        error={validationErrors.phone}
        keyboardType="phone-pad"
        leftIcon="phone"
        helperText="Confirm your phone number for bookings"
      />

      <Button
        title="Continue to Documents"
        onPress={() => goToStep(2)}
        size="lg"
        rightIcon={<Icon name="arrow-right" size={18} color="#FFF" />}
      />
    </Animated.View>
  );

  // ---- Step 2: Document Upload ----
  const renderStep2 = () => (
    <Animated.View style={{transform: [{translateX: slideAnim}]}}>
      <Text style={[styles.stepTitle, {color: colors.textPrimary}]}>
        Document Upload
      </Text>
      <Text style={[styles.stepDesc, {color: colors.textTertiary}]}>
        Upload your identity document. Certifications are optional but
        recommended.
      </Text>

      {/* Identity Document */}
      <DocumentUploader
        label="Identity Document"
        selectedFile={identityDocument}
        onSelect={file => {
          setIdentityDocument(file);
          setValidationErrors(prev => ({...prev, identityDocument: ''}));
        }}
        onRemove={() => setIdentityDocument(null)}
        required
        maxSizeMB={10}
        error={validationErrors.identityDocument}
        helperText="National ID, Passport, or Driver's License"
      />

      {/* Certifications */}
      <CertificationList
        certifications={certifications}
        onChange={setCertifications}
        maxCount={5}
        maxSizeMB={10}
      />

      <View style={styles.stepButtons}>
        <Button
          title="Back"
          variant="ghost"
          onPress={() => setStep(1)}
          style={{flex: 1}}
        />
        <View style={{width: Spacing.md}} />
        <Button
          title="Review & Submit"
          onPress={() => goToStep(3)}
          size="lg"
          style={{flex: 2}}
          rightIcon={<Icon name="arrow-right" size={18} color="#FFF" />}
        />
      </View>
    </Animated.View>
  );

  // ---- Step 3: Review & Submit ----
  const renderStep3 = () => (
    <Animated.View style={{transform: [{translateX: slideAnim}]}}>
      <Text style={[styles.stepTitle, {color: colors.textPrimary}]}>
        Review & Submit
      </Text>
      <Text style={[styles.stepDesc, {color: colors.textTertiary}]}>
        Please review your information before submitting.
      </Text>

      {/* Bio summary */}
      <View
        style={[
          styles.reviewCard,
          {backgroundColor: colors.card},
          Shadows.sm,
        ]}>
        <View style={styles.reviewHeader}>
          <Text
            style={[
              styles.reviewLabel,
              {color: colors.textPrimary},
            ]}>
            Bio
          </Text>
          <TouchableOpacity onPress={() => setStep(1)}>
            <Text
              style={[
                styles.editLink,
                {color: colors.primary},
              ]}>
              Edit
            </Text>
          </TouchableOpacity>
        </View>
        <Text
          style={[styles.reviewValue, {color: colors.textSecondary}]}>
          {bio}
        </Text>
      </View>

      {/* Address summary */}
      <View
        style={[
          styles.reviewCard,
          {backgroundColor: colors.card},
          Shadows.sm,
        ]}>
        <View style={styles.reviewHeader}>
          <Text
            style={[
              styles.reviewLabel,
              {color: colors.textPrimary},
            ]}>
            Address
          </Text>
          <TouchableOpacity onPress={() => setStep(1)}>
            <Text
              style={[
                styles.editLink,
                {color: colors.primary},
              ]}>
              Edit
            </Text>
          </TouchableOpacity>
        </View>
        <Text
          style={[styles.reviewValue, {color: colors.textSecondary}]}>
          {address}
        </Text>
      </View>

      {/* Phone summary */}
      <View
        style={[
          styles.reviewCard,
          {backgroundColor: colors.card},
          Shadows.sm,
        ]}>
        <View style={styles.reviewHeader}>
          <Text
            style={[
              styles.reviewLabel,
              {color: colors.textPrimary},
            ]}>
            Phone
          </Text>
          <TouchableOpacity onPress={() => setStep(1)}>
            <Text
              style={[
                styles.editLink,
                {color: colors.primary},
              ]}>
              Edit
            </Text>
          </TouchableOpacity>
        </View>
        <Text
          style={[styles.reviewValue, {color: colors.textSecondary}]}>
          {phone}
        </Text>
      </View>

      {/* Documents summary */}
      <View
        style={[
          styles.reviewCard,
          {backgroundColor: colors.card},
          Shadows.sm,
        ]}>
        <View style={styles.reviewHeader}>
          <Text
            style={[
              styles.reviewLabel,
              {color: colors.textPrimary},
            ]}>
            Documents
          </Text>
          <TouchableOpacity onPress={() => setStep(2)}>
            <Text
              style={[
                styles.editLink,
                {color: colors.primary},
              ]}>
              Edit
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.docSummary}>
          <View style={styles.docItem}>
            <Icon name="file-check" size={18} color={colors.success} />
            <Text
              style={[
                styles.docItemText,
                {color: colors.textSecondary},
              ]}>
              {identityDocument?.name || 'No identity document'}
            </Text>
          </View>
          {certifications.length > 0 && (
            <View style={styles.docItem}>
              <Icon
                name="certificate"
                size={18}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.docItemText,
                  {color: colors.textSecondary},
                ]}>
                {certifications.length} certification
                {certifications.length !== 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.stepButtons}>
        <Button
          title="Back"
          variant="ghost"
          onPress={() => setStep(2)}
          style={{flex: 1}}
        />
        <View style={{width: Spacing.md}} />
        <Button
          title="Submit for Review"
          onPress={() => setShowConfirmation(true)}
          size="lg"
          style={{flex: 2}}
          isLoading={isSubmitting}
        />
      </View>
    </Animated.View>
  );

  // If already submitted and PENDING, show approval pending card
  if (isSubmitted || user?.vettingStatus === VettingStatus.PENDING) {
    return (
      <Modal
        visible={true}
        animationType="fade"
        transparent={false}
        presentationStyle="fullScreen">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.container, {backgroundColor: colors.background}]}>
          <ScrollView
            contentContainerStyle={styles.pendingScrollContent}
            showsVerticalScrollIndicator={false}>
            <ApprovalPendingCard providerName={user?.providerId} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    );
  }

  return (
    <Modal
      visible={true}
      animationType="slide"
      transparent={false}
      presentationStyle="fullScreen">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, {backgroundColor: colors.background}]}>
        {/* Blocker Header */}
        <View style={[styles.header, {backgroundColor: colors.primary}]}>
          <Text style={styles.headerTitle}>Complete Your Profile</Text>
          <Text style={styles.headerSub}>
            Required before you can start receiving bookings
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {renderProgress()}

          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
        </ScrollView>

        {/* Confirmation Modal */}
        <Modal
          visible={showConfirmation}
          transparent
          animationType="fade"
          onRequestClose={() => setShowConfirmation(false)}>
          <View style={styles.confirmOverlay}>
            <View
              style={[
                styles.confirmCard,
                {backgroundColor: colors.card},
              ]}>
              <View
                style={[
                  styles.confirmIcon,
                  {backgroundColor: colors.primary + '15'},
                ]}>
                <Icon
                  name="send-check"
                  size={32}
                  color={colors.primary}
                />
              </View>
              <Text
                style={[
                  styles.confirmTitle,
                  {color: colors.textPrimary},
                ]}>
                Submit Profile?
              </Text>
              <Text
                style={[
                  styles.confirmText,
                  {color: colors.textSecondary},
                ]}>
                Once submitted, your profile will be reviewed by your
                assigned provider. You won't be able to edit it until
                the review is complete.
              </Text>
              <View style={styles.confirmButtons}>
                <Button
                  title="Cancel"
                  variant="ghost"
                  onPress={() => setShowConfirmation(false)}
                  style={{flex: 1}}
                />
                <View style={{width: Spacing.md}} />
                <Button
                  title="Submit"
                  onPress={handleSubmit}
                  isLoading={isSubmitting}
                  style={{flex: 1}}
                />
              </View>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
    color: '#FFF',
  },
  headerSub: {
    fontSize: FontSize.body,
    color: '#FFFFFF99',
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  scrollContent: {
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  pendingScrollContent: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },
  progressStep: {
    alignItems: 'center',
  },
  progressDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressNumber: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold as any,
  },
  progressLine: {
    flex: 1,
    height: 2,
    marginHorizontal: Spacing.sm,
  },
  progressLabel: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xs,
    fontWeight: FontWeight.medium as any,
  },
  stepTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.xs,
  },
  stepDesc: {
    fontSize: FontSize.body,
    marginBottom: Spacing.xl,
    lineHeight: 22,
  },
  stepButtons: {
    flexDirection: 'row',
    marginTop: Spacing.lg,
    marginBottom: Spacing.xxxl,
  },
  reviewCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  reviewLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
  },
  editLink: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  reviewValue: {
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  docSummary: {
    gap: Spacing.sm,
  },
  docItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  docItemText: {
    fontSize: FontSize.bodySmall,
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: Colors.light.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Spacing.radiusXl,
    padding: Spacing.xxl,
    alignItems: 'center',
    ...Shadows.xl,
  },
  confirmIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  confirmTitle: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  confirmText: {
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
  },
  confirmButtons: {
    flexDirection: 'row',
    width: '100%',
  },
});

export default ProfileCompletionScreen;
