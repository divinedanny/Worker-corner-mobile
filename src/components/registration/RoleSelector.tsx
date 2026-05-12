/**
 * WorkersCorner - RoleSelector Component
 * Provider/Individual role selection with conditional disable logic
 * Rules: Primary forces INDIVIDUAL, Secondary/Tertiary requires PROVIDER
 */

import React, {useMemo} from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {
  Classification,
  UserRole,
  isIndividualForced,
  isProviderRequired,
} from '@constants/classifications';

interface RoleOption {
  value: UserRole;
  label: string;
  description: string;
  icon: string;
}

interface RoleSelectorProps {
  classification?: Classification | null;
  selectedRole?: UserRole | null;
  onSelect: (role: UserRole) => void;
  error?: string;
}

const roleOptions: RoleOption[] = [
  {
    value: UserRole.INDIVIDUAL,
    label: 'Individual',
    description: 'I am a solo worker offering services directly',
    icon: 'account',
  },
  {
    value: UserRole.PROVIDER,
    label: 'Provider',
    description: 'I manage a team/business that offers services',
    icon: 'domain',
  },
];

const RoleSelector: React.FC<RoleSelectorProps> = ({
  classification,
  selectedRole,
  onSelect,
  error,
}) => {
  const colors = Colors.light;

  // Determine auto-assigned role and disabled state based on classification
  const {forcedRole, isDisabled, helperText} = useMemo(() => {
    if (!classification) {
      return {
        forcedRole: null,
        isDisabled: true,
        helperText: 'Select a classification first to determine your role',
      };
    }

    if (isIndividualForced(classification)) {
      return {
        forcedRole: UserRole.INDIVIDUAL,
        isDisabled: true,
        helperText: `${classification.toLowerCase()} classification requires you to register as an Individual`,
      };
    }

    if (isProviderRequired(classification)) {
      return {
        forcedRole: UserRole.PROVIDER,
        isDisabled: true,
        helperText: `${classification.toLowerCase()} classification requires you to register as a Provider`,
      };
    }

    return {
      forcedRole: null,
      isDisabled: false,
      helperText: 'Select your role',
    };
  }, [classification]);

  // If a role is forced, notify parent
  React.useEffect(() => {
    if (forcedRole && selectedRole !== forcedRole) {
      onSelect(forcedRole);
    }
  }, [forcedRole, selectedRole, onSelect]);

  const effectiveRole = forcedRole || selectedRole;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, {color: colors.textPrimary}]}>
        Role *
      </Text>

      <View style={styles.optionsContainer}>
        {roleOptions.map(option => {
          const isSelected = effectiveRole === option.value;
          const isOptionDisabled = isDisabled && forcedRole !== option.value;

          return (
            <TouchableOpacity
              key={option.value}
              activeOpacity={isOptionDisabled ? 1 : 0.8}
              onPress={() => {
                if (!isDisabled) {
                  onSelect(option.value);
                }
              }}
              disabled={isOptionDisabled}
              style={[
                styles.roleCard,
                {
                  backgroundColor: isSelected
                    ? colors.primaryLight + '30'
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.primary
                    : isOptionDisabled
                    ? colors.border
                    : colors.border,
                  borderWidth: isSelected ? 2 : 1.5,
                  opacity: isOptionDisabled ? 0.5 : 1,
                },
              ]}>
              <View style={styles.iconContainer}>
                <Icon
                  name={option.icon}
                  size={28}
                  color={
                    isSelected ? colors.primary : colors.gray400
                  }
                />
              </View>

              <View style={styles.textContainer}>
                <Text
                  style={[
                    styles.roleLabel,
                    {
                      color: isOptionDisabled
                        ? colors.gray400
                        : colors.textPrimary,
                    },
                  ]}>
                  {option.label}
                  {forcedRole === option.value && (
                    <Text style={[styles.autoText, {color: colors.primary}]}>
                      {' '}
                      (Auto-selected)
                    </Text>
                  )}
                </Text>
                <Text
                  style={[
                    styles.roleDescription,
                    {color: colors.textTertiary},
                  ]}>
                  {option.description}
                </Text>
              </View>

              {isSelected && (
                <View
                  style={[
                    styles.checkIndicator,
                    {backgroundColor: colors.primary},
                  ]}>
                  <Icon name="check" size={16} color="#FFF" />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.helper, {color: colors.textTertiary}]}>
        {helperText}
      </Text>

      {error && (
        <Text style={[styles.error, {color: colors.error}]}>{error}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
    marginBottom: Spacing.xs,
  },
  optionsContainer: {
    gap: Spacing.md,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusLg,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: Spacing.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  roleLabel: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.xxs,
  },
  roleDescription: {
    fontSize: FontSize.bodySmall,
  },
  autoText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.regular as any,
    fontStyle: 'italic',
  },
  checkIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  helper: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xs,
    marginLeft: Spacing.xs,
  },
  error: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
    marginLeft: Spacing.xs,
  },
});

export default RoleSelector;
