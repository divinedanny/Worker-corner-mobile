/**
 * WorkersCorner - CustomerConfirmationModal
 * Enhanced rating modal for customer to confirm job completion
 * Status transition: COMPLETED_WORKER -> FINALIZED
 * Includes: star rating (REQUIRED), review textarea, tip selection
 * Success: Animated checkmark + payment release confirmation
 */

import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import Button from '@components/common/Button';
import {formatCurrency} from '@utils/helpers';

interface CustomerConfirmationModalProps {
  visible: boolean;
  workerName: string;
  onSubmit: (rating: number, review: string, tip: number) => void;
  onCancel: () => void;
  loading?: boolean;
}

const CustomerConfirmationModal: React.FC<CustomerConfirmationModalProps> = ({
  visible,
  workerName,
  onSubmit,
  onCancel,
  loading = false,
}) => {
  const colors = Colors.light;
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [tip, setTip] = useState('');
  const [hoveredStar, setHoveredStar] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const successScaleAnim = useRef(new Animated.Value(0)).current;
  const checkmarkAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setRating(0);
      setReview('');
      setTip('');
      setHoveredStar(0);
      setSubmitted(false);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.8);
      successScaleAnim.setValue(0);
      checkmarkAnim.setValue(0);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, fadeAnim, scaleAnim]);

  const handleSubmit = () => {
    if (rating === 0) return;

    const tipAmount = tip ? parseFloat(tip) : 0;

    if (submitted) {
      onSubmit(rating, review, tipAmount);
      return;
    }

    // Show success animation
    setSubmitted(true);
    Animated.parallel([
      Animated.spring(successScaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(checkmarkAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Auto-close after success animation
      setTimeout(() => {
        onSubmit(rating, review, tipAmount);
      }, 2000);
    });
  };

  const getRatingLabel = (): string => {
    switch (rating) {
      case 1:
        return 'Poor';
      case 2:
        return 'Fair';
      case 3:
        return 'Good';
      case 4:
        return 'Very Good';
      case 5:
        return 'Excellent!';
      default:
        return 'Tap a star to rate (required)';
    }
  };

  const tipPresets = [5, 10, 20];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onCancel}>
      <Animated.View
        style={[
          styles.overlay,
          {backgroundColor: colors.overlay, opacity: fadeAnim},
        ]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}>
          <Animated.View
            style={[
              styles.modalContainer,
              {
                backgroundColor: colors.modal,
                transform: [{scale: submitted ? 1 : scaleAnim}],
              },
              Shadows.xl,
            ]}>
            {!submitted ? (
              <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                {/* Close Button */}
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={onCancel}
                  hitSlop={{top: 10, right: 10, bottom: 10, left: 10}}>
                  <Icon
                    name="close"
                    size={24}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>

                {/* Header */}
                <View style={styles.header}>
                  <View
                    style={[
                      styles.iconCircle,
                      {backgroundColor: colors.warningLight},
                    ]}>
                    <Icon
                      name="account-check"
                      size={32}
                      color={colors.warning}
                    />
                  </View>
                  <Text
                    style={[styles.title, {color: colors.textPrimary}]}>
                    Confirm Job Completion
                  </Text>
                  <Text
                    style={[
                      styles.subtitle,
                      {color: colors.textSecondary},
                    ]}>
                    {workerName} has marked the job as complete. Please review
                    and confirm.
                  </Text>
                </View>

                {/* Star Rating */}
                <View style={styles.starsContainer}>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <TouchableOpacity
                        key={star}
                        activeOpacity={0.6}
                        onPressIn={() => setHoveredStar(star)}
                        onPressOut={() => setHoveredStar(0)}
                        onPress={() => setRating(star)}>
                        <Animated.View>
                          <Icon
                            name={
                              star <= (hoveredStar || rating)
                                ? 'star'
                                : 'star-outline'
                            }
                            size={44}
                            color={
                              star <= (hoveredStar || rating)
                                ? '#F59E0B'
                                : colors.gray300
                            }
                            style={styles.starIcon}
                          />
                        </Animated.View>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text
                    style={[
                      styles.ratingLabel,
                      {
                        color:
                          rating > 0 ? colors.primary : colors.textTertiary,
                      },
                    ]}>
                    {getRatingLabel()}
                  </Text>
                </View>

                {/* Review Input */}
                <View style={styles.inputContainer}>
                  <Text
                    style={[
                      styles.inputLabel,
                      {color: colors.textSecondary},
                    ]}>
                    Review (optional)
                  </Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: colors.gray100,
                        color: colors.textPrimary,
                        borderColor: colors.border,
                      },
                    ]}
                    multiline
                    numberOfLines={3}
                    maxLength={500}
                    placeholder="Share details about your experience..."
                    placeholderTextColor={colors.textTertiary}
                    value={review}
                    onChangeText={setReview}
                    textAlignVertical="top"
                  />
                  <Text
                    style={[styles.charCount, {color: colors.textTertiary}]}>
                    {review.length}/500
                  </Text>
                </View>

                {/* Tip Section */}
                <View style={styles.tipContainer}>
                  <Text
                    style={[
                      styles.inputLabel,
                      {color: colors.textSecondary},
                    ]}>
                    Add a tip (optional)
                  </Text>
                  <View style={styles.tipPresets}>
                    {tipPresets.map(preset => (
                      <TouchableOpacity
                        key={preset}
                        style={[
                          styles.tipButton,
                          {
                            backgroundColor:
                              tip === String(preset)
                                ? colors.success
                                : colors.gray100,
                            borderColor:
                              tip === String(preset)
                                ? colors.success
                                : colors.border,
                          },
                        ]}
                        onPress={() => setTip(String(preset))}>
                        <Text
                          style={[
                            styles.tipButtonText,
                            {
                              color:
                                tip === String(preset)
                                  ? '#FFF'
                                  : colors.textPrimary,
                            },
                          ]}>
                          {formatCurrency(preset)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    <TextInput
                      style={[
                        styles.tipCustomInput,
                        {
                          backgroundColor: colors.gray100,
                          color: colors.textPrimary,
                          borderColor: colors.border,
                        },
                      ]}
                      placeholder="Custom"
                      placeholderTextColor={colors.textTertiary}
                      keyboardType="decimal-pad"
                      value={tip}
                      onChangeText={setTip}
                    />
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.actions}>
                  <Button
                    title={
                      rating === 0
                        ? 'Select a Rating to Continue'
                        : 'Submit Confirmation'
                    }
                    onPress={handleSubmit}
                    variant="primary"
                    size="lg"
                    disabled={rating === 0}
                    isLoading={loading}
                  />
                  <Button
                    title="Cancel"
                    onPress={onCancel}
                    variant="ghost"
                    size="md"
                    disabled={loading}
                  />
                </View>
              </ScrollView>
            ) : (
              /* Success Animation */
              <View style={styles.successContainer}>
                <Animated.View
                  style={{
                    transform: [{scale: successScaleAnim}],
                    alignItems: 'center',
                  }}>
                  <View
                    style={[
                      styles.successCircle,
                      {backgroundColor: colors.successLight},
                    ]}>
                    <Animated.View
                      style={{
                        opacity: checkmarkAnim,
                        transform: [
                          {
                            scale: checkmarkAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.5, 1],
                            }),
                          },
                        ],
                      }}>
                      <Icon
                        name="check-bold"
                        size={56}
                        color={colors.success}
                      />
                    </Animated.View>
                  </View>
                  <Text
                    style={[
                      styles.successTitle,
                      {color: colors.textPrimary},
                    ]}>
                    Thank You!
                  </Text>
                  <Text
                    style={[
                      styles.successSubtitle,
                      {color: colors.textSecondary},
                    ]}>
                    Your confirmation has been submitted.
                  </Text>
                  {tip && parseFloat(tip) > 0 && (
                    <Text
                      style={[
                        styles.tipConfirmText,
                        {color: colors.success},
                      ]}>
                      + {formatCurrency(parseFloat(tip))} tip sent to{' '}
                      {workerName}
                    </Text>
                  )}
                  <Text
                    style={[
                      styles.paymentText,
                      {color: colors.textSecondary},
                    ]}>
                    Payment is being released to {workerName}.
                  </Text>
                </Animated.View>
              </View>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  keyboardView: {
    width: '100%',
    maxWidth: 420,
  },
  modalContainer: {
    borderRadius: Spacing.radiusXl,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  scrollContent: {
    padding: Spacing.xl,
  },
  closeButton: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    zIndex: 10,
    padding: Spacing.sm,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    marginTop: Spacing.sm,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.body,
    textAlign: 'center',
  },
  starsContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  starsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  starIcon: {
    marginHorizontal: Spacing.xxs,
  },
  ratingLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  inputContainer: {
    marginBottom: Spacing.lg,
  },
  inputLabel: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
    marginBottom: Spacing.xs,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    minHeight: 80,
    fontSize: FontSize.body,
    lineHeight: 20,
  },
  charCount: {
    fontSize: FontSize.caption,
    textAlign: 'right',
    marginTop: Spacing.xs,
  },
  tipContainer: {
    marginBottom: Spacing.lg,
  },
  tipPresets: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  tipButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
  },
  tipButtonText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.semiBold as any,
  },
  tipCustomInput: {
    flex: 1,
    minWidth: 80,
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.bodySmall,
  },
  actions: {
    gap: Spacing.sm,
  },
  successContainer: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 400,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  successTitle: {
    fontSize: FontSize.h2,
    fontWeight: FontWeight.bold as any,
    marginBottom: Spacing.sm,
  },
  successSubtitle: {
    fontSize: FontSize.bodyLarge,
    textAlign: 'center',
  },
  tipConfirmText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
    marginTop: Spacing.md,
  },
  paymentText: {
    fontSize: FontSize.body,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
});

export default CustomerConfirmationModal;
