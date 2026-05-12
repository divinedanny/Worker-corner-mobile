/**
 * WorkersCorner - Dropdown Component
 * Reusable searchable dropdown with cascading support
 */

import React, {useState, useCallback, useRef, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';

export interface DropdownOption {
  label: string;
  value: string;
  [key: string]: any;
}

interface DropdownProps {
  label?: string;
  placeholder?: string;
  options: DropdownOption[];
  selectedValue?: string | null;
  onSelect: (option: DropdownOption) => void;
  error?: string;
  disabled?: boolean;
  searchable?: boolean;
  loading?: boolean;
  containerStyle?: any;
  helperText?: string;
}

const Dropdown: React.FC<DropdownProps> = ({
  label,
  placeholder = 'Select an option',
  options,
  selectedValue,
  onSelect,
  error,
  disabled = false,
  searchable = true,
  loading = false,
  containerStyle,
  helperText,
}) => {
  const colors = Colors.light;
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const selectedOption = options.find(o => o.value === selectedValue);

  const filteredOptions = searchQuery
    ? options.filter(o =>
        o.label.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : options;

  const handleSelect = useCallback(
    (option: DropdownOption) => {
      onSelect(option);
      setIsOpen(false);
      setSearchQuery('');
    },
    [onSelect],
  );

  const borderColor = error
    ? colors.error
    : isOpen
    ? colors.primary
    : colors.border;

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[styles.label, {color: colors.textPrimary}]}>
          {label}
        </Text>
      )}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => !disabled && setIsOpen(true)}
        disabled={disabled || loading}
        style={[
          styles.trigger,
          {
            borderColor,
            backgroundColor: disabled ? colors.gray100 : colors.surface,
          },
        ]}>
        <Text
          style={[
            styles.triggerText,
            {
              color: selectedOption ? colors.textPrimary : colors.gray400,
            },
          ]}
          numberOfLines={1}>
          {selectedOption?.label || placeholder}
        </Text>
        {loading ? (
          <Icon name="loading" size={20} color={colors.gray400} />
        ) : (
          <Icon
            name={isOpen ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.gray400}
          />
        )}
      </TouchableOpacity>

      {helperText && !error && (
        <Text style={[styles.helper, {color: colors.textTertiary}]}>
          {helperText}
        </Text>
      )}
      {error && (
        <Text style={[styles.error, {color: colors.error}]}>{error}</Text>
      )}

      <Modal
        visible={isOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}>
          <Pressable style={styles.backdrop} onPress={() => setIsOpen(false)} />
          <View
            style={[
              styles.modalContent,
              {backgroundColor: colors.modal},
            ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, {color: colors.textPrimary}]}>
                {label || 'Select'}
              </Text>
              <TouchableOpacity onPress={() => setIsOpen(false)}>
                <Icon name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {searchable && (
              <View
                style={[
                  styles.searchContainer,
                  {backgroundColor: colors.gray100},
                ]}>
                <Icon
                  name="magnify"
                  size={20}
                  color={colors.gray400}
                  style={styles.searchIcon}
                />
                <TextInput
                  style={[
                    styles.searchInput,
                    {color: colors.textPrimary},
                  ]}
                  placeholder="Search..."
                  placeholderTextColor={colors.gray400}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoFocus
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Icon name="close-circle" size={18} color={colors.gray400} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            <FlatList
              data={filteredOptions}
              keyExtractor={item => item.value}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={[
                    styles.option,
                    selectedValue === item.value && {
                      backgroundColor: colors.primaryLight + '30',
                    },
                  ]}
                  onPress={() => handleSelect(item)}>
                  <Text
                    style={[
                      styles.optionText,
                      {color: colors.textPrimary},
                      selectedValue === item.value && {
                        color: colors.primary,
                        fontWeight: FontWeight.semiBold as any,
                      },
                    ]}>
                    {item.label}
                  </Text>
                  {selectedValue === item.value && (
                    <Icon name="check" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              )}
              ListEmptyComponent={() => (
                <View style={styles.emptyContainer}>
                  <Text
                    style={[
                      styles.emptyText,
                      {color: colors.textTertiary},
                    ]}>
                    No options found
                  </Text>
                </View>
              )}
              contentContainerStyle={styles.optionsList}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: Spacing.inputHeight,
    borderWidth: 1.5,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.md,
  },
  triggerText: {
    fontSize: FontSize.bodyLarge,
    flex: 1,
    marginRight: Spacing.sm,
  },
  helper: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
    marginLeft: Spacing.xs,
  },
  error: {
    fontSize: FontSize.caption,
    marginTop: Spacing.xxs,
    marginLeft: Spacing.xs,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.light.overlay,
  },
  modalContent: {
    maxHeight: '70%',
    borderTopLeftRadius: Spacing.radiusXl,
    borderTopRightRadius: Spacing.radiusXl,
    paddingTop: Spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.semiBold as any,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.md,
    height: 44,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.bodyLarge,
    height: 44,
  },
  optionsList: {
    paddingBottom: Spacing.xl,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  optionText: {
    fontSize: FontSize.bodyLarge,
    flex: 1,
  },
  emptyContainer: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FontSize.body,
  },
});

export default Dropdown;
