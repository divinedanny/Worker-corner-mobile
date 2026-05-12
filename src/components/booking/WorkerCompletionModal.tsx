/**
 * WorkersCorner - WorkerCompletionModal
 * Modal for talent to mark job as complete with notes and checklist
 * Status transition: ARRIVED -> COMPLETED_WORKER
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

interface WorkerCompletionModalProps {
  visible: boolean;
  onSubmit: (notes: string) => void;
  onCancel: () => void;
  loading?: boolean;
}

const WorkerCompletionModal: React.FC<WorkerCompletionModalProps> = ({
  visible,
  onSubmit,
  onCancel,
  loading = false,
}) => {
  const colors = Colors.light;
  const [notes, setNotes] = useState('');
  const [isChecked, setIsChecked] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (visible) {
      setNotes('');
      setIsChecked(false);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.8);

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
    if (!isChecked) return;
    onSubmit(notes);
  };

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
                transform: [{scale: scaleAnim}],
              },
              Shadows.xl,
            ]}>
            {/* Close Button */}
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onCancel}
              hitSlop={{top: 10, right: 10, bottom: 10, left: 10}}>
              <Icon name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>

            {/* Header */}
            <View style={styles.header}>
              <View
                style={[
                  styles.iconCircle,
                  {backgroundColor: colors.successLight},
                ]}>
                <Icon name="check-circle" size={32} color={colors.success} />
              </View>
              <Text style={[styles.title, {color: colors.textPrimary}]}>
                Mark Job as Complete?
              </Text>
              <Text style={[styles.subtitle, {color: colors.textSecondary}]}>
                Please confirm that you have completed all agreed work before
                submitting.
              </Text>
            </View>

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {/* Checklist */}
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setIsChecked(!isChecked)}
                activeOpacity={0.8}>
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: isChecked
                        ? colors.success
                        : colors.gray100,
                      borderColor: isChecked ? colors.success : colors.border,
                    },
                  ]}>
                  {isChecked && (
                    <Icon name="check" size={16} color="#FFF" />
                  )}
                </View>
                <Text
                  style={[
                    styles.checklistText,
                    {
                      color: isChecked
                        ? colors.textPrimary
                        : colors.textSecondary,
                    },
                  ]}>
                  I have completed all agreed work
                </Text>
              </TouchableOpacity>

              {/* Notes Input */}
              <View style={styles.notesContainer}>
                <Text
                  style={[
                    styles.inputLabel,
                    {color: colors.textSecondary},
                  ]}>
                  Notes (optional)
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
                  numberOfLines={4}
                  maxLength={500}
                  placeholder="Add any notes about the work completed..."
                  placeholderTextColor={colors.textTertiary}
                  value={notes}
                  onChangeText={setNotes}
                  textAlignVertical="top"
                />
                <Text
                  style={[styles.charCount, {color: colors.textTertiary}]}>
                  {notes.length}/500
                </Text>
              </View>

              {/* Info Box */}
              <View
                style={[
                  styles.infoBox,
                  {backgroundColor: colors.infoLight},
                ]}>
                <Icon
                  name="information-outline"
                  size={18}
                  color={colors.info}
                />
                <Text
                  style={[
                    styles.infoText,
                    {color: colors.textSecondary},
                  ]}>
                  After submitting, the customer will be asked to confirm
                  completion and release payment.
                </Text>
              </View>

              {/* Action Buttons */}
              <View style={styles.actions}>
                <Button
                  title={
                    !isChecked
                      ? 'Check the box to continue'
                      : 'Submit Completion'
                  }
                  onPress={handleSubmit}
                  variant="primary"
                  size="lg"
                  disabled={!isChecked}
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
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.xl,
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
  scrollContent: {
    padding: Spacing.xl,
    paddingTop: 0,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: Spacing.lg,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  checklistText: {
    flex: 1,
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  notesContainer: {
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
    minHeight: 100,
    fontSize: FontSize.body,
    lineHeight: 20,
  },
  charCount: {
    fontSize: FontSize.caption,
    textAlign: 'right',
    marginTop: Spacing.xs,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: FontSize.bodySmall,
    lineHeight: 18,
  },
  actions: {
    gap: Spacing.sm,
  },
});

export default WorkerCompletionModal;
