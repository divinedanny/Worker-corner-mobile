/**
 * WorkersCorner - RejectionScreen
 * Shown when Individual is REJECTED by provider
 * Red/warning header with rejection reason
 * Options: Choose Another Provider, Update Profile, Contact Support
 * Cannot access dashboard until approved by new provider
 */

import React, {useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Modal,
  AccessibilityInfo,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {useStore} from '@stores/useStore';
import Button from '@components/common/Button';
import VettingStatusBadge from '@components/vetting/VettingStatusBadge';

interface RejectionScreenProps {
  rejectionReason?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  onChooseAnotherProvider?: () => void;
  onUpdateProfile?: () => void;
  onContactSupport?: () => void;
}

const RejectionScreen: React.FC<RejectionScreenProps> = ({
  rejectionReason = 'Your profile does not meet our current requirements.',
  rejectedBy,
  rejectedAt,
  onChooseAnotherProvider,
  onUpdateProfile,
  onContactSupport,
}) => {
  const colors = Colors.light;
  const user = useStore(state => state.user);

  React.useEffect(() => {
    AccessibilityInfo.announceForAccessibility(
      'Your application was not approved. Please choose another option to continue.',
    );
  }, []);

  const handleContactSupport = useCallback(() => {
    if (onContactSupport) {
      onContactSupport();
      return;
    }
    const email = 'support@workerscorner.co.zw';
    const subject = `Profile Rejection Appeal - ${user?.email || 'User'}`;
    const body = `Hello Support Team,\n\nMy profile was rejected.${rejectedBy ? ` Rejected by: ${rejectedBy}.` : ''}\n\nReason given: ${rejectionReason}\n\nI would like to appeal this decision or get more information.\n\nThank you.`;

    Linking.openURL(
      `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    ).catch(() => {
      // Fallback
    });
  }, [onContactSupport, rejectionReason, rejectedBy, user]);

  const formattedDate = rejectedAt
    ? new Date(rejectedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <Modal
      visible={true}
      animationType="fade"
      transparent={false}
      presentationStyle="fullScreen">
      <View style={[styles.container, {backgroundColor: colors.background}]}>
        {/* Warning Header */}
        <View style={[styles.header, {backgroundColor: colors.error}]}>
          <View style={styles.headerIcon}>
            <Icon name="close-circle-outline" size={48} color="#FFF" />
          </View>
          <Text style={styles.headerTitle}>Application Not Approved</Text>
          <Text style={styles.headerSub}>
            Your profile was not approved by{' '}
            {rejectedBy || 'your provider'}
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Status Badge */}
          <View style={styles.statusRow}>
            <VettingStatusBadge status="REJECTED" variant="banner" />
          </View>

          {/* Rejection Details Card */}
          <View
            style={[
              styles.detailsCard,
              {backgroundColor: colors.card},
              Shadows.md,
            ]}>
            <Text
              style={[
                styles.detailsLabel,
                {color: colors.textTertiary},
              ]}>
              Reason for Rejection
            </Text>
            <Text
              style={[
                styles.detailsReason,
                {color: colors.textPrimary},
              ]}>
              {rejectionReason}
            </Text>

            {formattedDate && (
              <View style={styles.metaRow}>
                <Icon
                  name="calendar-clock"
                  size={14}
                  color={colors.textTertiary}
                />
                <Text
                  style={[
                    styles.metaText,
                    {color: colors.textTertiary},
                  ]}>
                  Reviewed on {formattedDate}
                </Text>
              </View>
            )}
          </View>

          {/* What to do next */}
          <Text
            style={[styles.sectionTitle, {color: colors.textPrimary}]}>
            What would you like to do?
          </Text>

          {/* Option 1: Choose Another Provider */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}
            onPress={onChooseAnotherProvider}
            accessibilityLabel="Choose another provider"
            accessibilityRole="button"
            activeOpacity={0.8}>
            <View
              style={[
                styles.optionIcon,
                {backgroundColor: colors.primary + '15'},
              ]}>
              <Icon
                name="store-search"
                size={28}
                color={colors.primary}
              />
            </View>
            <View style={styles.optionText}>
              <Text
                style={[
                  styles.optionTitle,
                  {color: colors.textPrimary},
                ]}>
                Choose Another Provider
              </Text>
              <Text
                style={[
                  styles.optionDesc,
                  {color: colors.textTertiary},
                ]}>
                Find a different provider that matches your skills and
                classification
              </Text>
            </View>
            <Icon
              name="chevron-right"
              size={24}
              color={colors.gray400}
            />
          </TouchableOpacity>

          {/* Option 2: Update Profile */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}
            onPress={onUpdateProfile}
            accessibilityLabel="Update profile"
            accessibilityRole="button"
            activeOpacity={0.8}>
            <View
              style={[
                styles.optionIcon,
                {backgroundColor: colors.secondary + '15'},
              ]}>
              <Icon
                name="account-edit"
                size={28}
                color={colors.secondary}
              />
            </View>
            <View style={styles.optionText}>
              <Text
                style={[
                  styles.optionTitle,
                  {color: colors.textPrimary},
                ]}>
                Update Profile
              </Text>
              <Text
                style={[
                  styles.optionDesc,
                  {color: colors.textTertiary},
                ]}>
                Edit your bio, address, or upload different documents
              </Text>
            </View>
            <Icon
              name="chevron-right"
              size={24}
              color={colors.gray400}
            />
          </TouchableOpacity>

          {/* Option 3: Contact Support */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              {backgroundColor: colors.card},
              Shadows.sm,
            ]}
            onPress={handleContactSupport}
            accessibilityLabel="Contact support"
            accessibilityRole="button"
            activeOpacity={0.8}>
            <View
              style={[
                styles.optionIcon,
                {backgroundColor: colors.info + '15'},
              ]}>
              <Icon
                name="headset"
                size={28}
                color={colors.info}
              />
            </View>
            <View style={styles.optionText}>
              <Text
                style={[
                  styles.optionTitle,
                  {color: colors.textPrimary},
                ]}>
                Contact Support
              </Text>
              <Text
                style={[
                  styles.optionDesc,
                  {color: colors.textTertiary},
                ]}>
                Appeal the decision or get help understanding the rejection
              </Text>
            </View>
            <Icon
              name="chevron-right"
              size={24}
              color={colors.gray400}
            />
          </TouchableOpacity>

          {/* Info box */}
          <View
            style={[
              styles.infoBox,
              {backgroundColor: colors.warningLight},
            ]}>
            <Icon
              name="lock"
              size={18}
              color={colors.warning}
            />
            <Text
              style={[
                styles.infoBoxText,
                {color: colors.warning},
              ]}>
              You cannot access the dashboard until your profile is approved
              by a provider. Select an option above to continue.
            </Text>
          </View>
        </ScrollView>
      </View>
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
    paddingBottom: Spacing.xxl,
    alignItems: 'center',
  },
  headerIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold as any,
    color: '#FFF',
    textAlign: 'center',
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
  statusRow: {
    marginBottom: Spacing.lg,
  },
  detailsCard: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  detailsLabel: {
    fontSize: FontSize.caption,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailsReason: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.medium as any,
    lineHeight: 24,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  metaText: {
    fontSize: FontSize.caption,
  },
  sectionTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.md,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.md,
  },
  optionIcon: {
    width: 52,
    height: 52,
    borderRadius: Spacing.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  optionDesc: {
    fontSize: FontSize.bodySmall,
    lineHeight: 18,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginTop: Spacing.lg,
  },
  infoBoxText: {
    flex: 1,
    fontSize: FontSize.bodySmall,
    lineHeight: 20,
  },
});

export default RejectionScreen;
