/**
 * WorkersCorner - SearchFilters Component
 * Bottom sheet modal with classification checkboxes, industry/profession dropdowns,
 * price range, price type toggles, radius selector, and sort options
 */

import React, {useState, useCallback, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors, ClassificationColors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import {Classification, PriceType} from '@constants/classifications';
import {SearchFilters as SearchFiltersType} from '@stores/useStore';
import Dropdown, {DropdownOption} from '@components/common/Dropdown';
import taxonomyApi from '@services/taxonomyApi';
import Button from '@components/common/Button';

interface SearchFiltersProps {
  visible: boolean;
  filters: SearchFiltersType;
  onApply: (filters: Partial<SearchFiltersType>) => void;
  onReset: () => void;
  onClose: () => void;
}

const CLASSIFICATION_OPTIONS: {value: Classification; label: string}[] = [
  {value: Classification.PRIMARY, label: 'Primary (Domestic)'},
  {value: Classification.SECONDARY, label: 'Secondary (Professional)'},
  {value: Classification.TERTIARY, label: 'Tertiary (Executive)'},
];

const PRICE_TYPE_OPTIONS: {value: PriceType; label: string}[] = [
  {value: PriceType.HOURLY, label: 'Hourly'},
  {value: PriceType.DAILY, label: 'Daily'},
  {value: PriceType.WEEKLY, label: 'Weekly'},
  {value: PriceType.MONTHLY, label: 'Monthly'},
];

const RADIUS_OPTIONS = [5, 10, 25, 50];
const SORT_OPTIONS: {
  value: SearchFiltersType['sortBy'];
  label: string;
  icon: string;
}[] = [
  {value: 'distance', label: 'Distance', icon: 'map-marker-distance'},
  {value: 'price_asc', label: 'Price: Low to High', icon: 'sort-ascending'},
  {value: 'price_desc', label: 'Price: High to Low', icon: 'sort-descending'},
  {value: 'rating', label: 'Rating', icon: 'star'},
];

const SearchFilters: React.FC<SearchFiltersProps> = ({
  visible,
  filters,
  onApply,
  onReset,
  onClose,
}) => {
  const colors = Colors.light;
  const [localFilters, setLocalFilters] =
    useState<SearchFiltersType>({...filters});

  // Reset local state when modal opens with new filters
  useEffect(() => {
    if (visible) {
      setLocalFilters({...filters});
      loadIndustries();
    }
  }, [visible, filters]);

  // Cascading dropdown states
  const [industryOptions, setIndustryOptions] = useState<DropdownOption[]>([]);
  const [professionOptions, setProfessionOptions] = useState<DropdownOption[]>([]);
  const [isLoadingIndustries, setIsLoadingIndustries] = useState(false);
  const [isLoadingProfessions, setIsLoadingProfessions] = useState(false);

  // Load industries when classification changes
  const loadIndustries = useCallback(async () => {
    if (!localFilters.classification) {
      setIndustryOptions([]);
      return;
    }
    setIsLoadingIndustries(true);
    try {
      const industries = await taxonomyApi.getIndustryTypes(
        localFilters.classification,
      );
      setIndustryOptions(
        industries.map(i => ({label: i.name, value: i.id})),
      );
    } catch {
      setIndustryOptions([]);
    } finally {
      setIsLoadingIndustries(false);
    }
  }, [localFilters.classification]);

  // Load professions when industry changes
  const loadProfessions = useCallback(async () => {
    if (!localFilters.industryTypeId) {
      setProfessionOptions([]);
      return;
    }
    setIsLoadingProfessions(true);
    try {
      const professions = await taxonomyApi.getProfessionSkills(
        localFilters.industryTypeId,
      );
      setProfessionOptions(
        professions.map(p => ({label: p.name, value: p.id})),
      );
    } catch {
      setProfessionOptions([]);
    } finally {
      setIsLoadingProfessions(false);
    }
  }, [localFilters.industryTypeId]);

  // Reload industries when classification changes locally
  useEffect(() => {
    if (visible) {
      loadIndustries();
    }
  }, [localFilters.classification, visible, loadIndustries]);

  // Reload professions when industry changes locally
  useEffect(() => {
    if (visible) {
      loadProfessions();
    }
  }, [localFilters.industryTypeId, visible, loadProfessions]);

  const handleApply = useCallback(() => {
    onApply({...localFilters});
    onClose();
  }, [localFilters, onApply, onClose]);

  const handleReset = useCallback(() => {
    setLocalFilters(prev => ({
      ...prev,
      classification: null,
      industryTypeId: null,
      professionSkillId: null,
      priceType: null,
      minPrice: null,
      maxPrice: null,
      radiusKm: 10,
      sortBy: 'distance',
    }));
    onReset();
  }, [onReset]);

  const countActiveFilters = useCallback((): number => {
    let count = 0;
    if (localFilters.classification) count++;
    if (localFilters.industryTypeId) count++;
    if (localFilters.professionSkillId) count++;
    if (localFilters.priceType) count++;
    if (localFilters.minPrice !== null) count++;
    if (localFilters.maxPrice !== null) count++;
    if (localFilters.radiusKm !== 10) count++;
    if (localFilters.sortBy !== 'distance') count++;
    return count;
  }, [localFilters]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.modalContent, {backgroundColor: colors.surface}]}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, {color: colors.textPrimary}]}>
                Filters
              </Text>
              {countActiveFilters() > 0 && (
                <Text style={[styles.subtitle, {color: colors.primary}]}>
                  {countActiveFilters()} active filter
                  {countActiveFilters() !== 1 ? 's' : ''}
                </Text>
              )}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Icon name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}>
            {/* Classification */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, {color: colors.textPrimary}]}>
                Classification
              </Text>
              <View style={styles.classificationRow}>
                {CLASSIFICATION_OPTIONS.map(opt => {
                  const isSelected =
                    localFilters.classification === opt.value;
                  const color = ClassificationColors[opt.value];
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[
                        styles.classChip,
                        {
                          borderColor: isSelected ? color : colors.border,
                          backgroundColor: isSelected
                            ? color + '18'
                            : colors.surface,
                        },
                      ]}
                      onPress={() =>
                        setLocalFilters(prev => ({
                          ...prev,
                          classification: isSelected ? null : opt.value,
                          industryTypeId: null,
                          professionSkillId: null,
                        }))
                      }>
                      <View
                        style={[
                          styles.classDot,
                          {backgroundColor: color},
                        ]}
                      />
                      <Text
                        style={[
                          styles.classText,
                          {
                            color: isSelected ? color : colors.textSecondary,
                          },
                        ]}>
                        {opt.label.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Industry Type */}
            <View style={styles.section}>
              <Dropdown
                label="Industry Type"
                placeholder="Select industry"
                options={industryOptions}
                selectedValue={localFilters.industryTypeId || undefined}
                onSelect={option =>
                  setLocalFilters(prev => ({
                    ...prev,
                    industryTypeId: option.value,
                    professionSkillId: null,
                  }))
                }
                loading={isLoadingIndustries}
                disabled={!localFilters.classification}
                helperText={
                  !localFilters.classification
                    ? 'Select a classification first'
                    : undefined
                }
              />
            </View>

            {/* Profession / Skill */}
            <View style={styles.section}>
              <Dropdown
                label="Profession / Skill"
                placeholder="Select profession"
                options={professionOptions}
                selectedValue={localFilters.professionSkillId || undefined}
                onSelect={option =>
                  setLocalFilters(prev => ({
                    ...prev,
                    professionSkillId: option.value,
                  }))
                }
                loading={isLoadingProfessions}
                disabled={!localFilters.industryTypeId}
                helperText={
                  !localFilters.industryTypeId
                    ? 'Select an industry first'
                    : undefined
                }
              />
            </View>

            {/* Price Type */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, {color: colors.textPrimary}]}>
                Price Type
              </Text>
              <View style={styles.priceTypeRow}>
                {PRICE_TYPE_OPTIONS.map(opt => {
                  const isSelected = localFilters.priceType === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[
                        styles.priceTypeChip,
                        {
                          borderColor: isSelected
                            ? colors.primary
                            : colors.border,
                          backgroundColor: isSelected
                            ? colors.primary + '18'
                            : colors.surface,
                        },
                      ]}
                      onPress={() =>
                        setLocalFilters(prev => ({
                          ...prev,
                          priceType: isSelected ? null : opt.value,
                        }))
                      }>
                      <Text
                        style={[
                          styles.priceTypeText,
                          {
                            color: isSelected
                              ? colors.primary
                              : colors.textSecondary,
                          },
                        ]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Price Range */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, {color: colors.textPrimary}]}>
                Price Range ($)
              </Text>
              <View style={styles.priceRangeRow}>
                <TextInput
                  style={[
                    styles.priceInput,
                    {
                      borderColor: colors.border,
                      color: colors.textPrimary,
                      backgroundColor: colors.surface,
                    },
                  ]}
                  placeholder="Min"
                  placeholderTextColor={colors.gray400}
                  keyboardType="numeric"
                  value={
                    localFilters.minPrice !== null
                      ? String(localFilters.minPrice)
                      : ''
                  }
                  onChangeText={text =>
                    setLocalFilters(prev => ({
                      ...prev,
                      minPrice: text ? parseFloat(text) : null,
                    }))
                  }
                />
                <Text style={[styles.priceDash, {color: colors.textTertiary}]}>
                  –
                </Text>
                <TextInput
                  style={[
                    styles.priceInput,
                    {
                      borderColor: colors.border,
                      color: colors.textPrimary,
                      backgroundColor: colors.surface,
                    },
                  ]}
                  placeholder="Max"
                  placeholderTextColor={colors.gray400}
                  keyboardType="numeric"
                  value={
                    localFilters.maxPrice !== null
                      ? String(localFilters.maxPrice)
                      : ''
                  }
                  onChangeText={text =>
                    setLocalFilters(prev => ({
                      ...prev,
                      maxPrice: text ? parseFloat(text) : null,
                    }))
                  }
                />
              </View>
            </View>

            {/* Radius */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, {color: colors.textPrimary}]}>
                Search Radius
              </Text>
              <View style={styles.radiusRow}>
                {RADIUS_OPTIONS.map(r => {
                  const isSelected = localFilters.radiusKm === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.radiusChip,
                        {
                          borderColor: isSelected
                            ? colors.primary
                            : colors.border,
                          backgroundColor: isSelected
                            ? colors.primary + '18'
                            : colors.surface,
                        },
                      ]}
                      onPress={() =>
                        setLocalFilters(prev => ({...prev, radiusKm: r}))
                      }>
                      <Text
                        style={[
                          styles.radiusText,
                          {
                            color: isSelected
                              ? colors.primary
                              : colors.textSecondary,
                          },
                        ]}>
                        {r} km
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Sort By */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, {color: colors.textPrimary}]}>
                Sort By
              </Text>
              <View style={styles.sortList}>
                {SORT_OPTIONS.map(opt => {
                  const isSelected = localFilters.sortBy === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[
                        styles.sortChip,
                        {
                          borderColor: isSelected
                            ? colors.primary
                            : colors.border,
                          backgroundColor: isSelected
                            ? colors.primary + '18'
                            : colors.surface,
                        },
                      ]}
                      onPress={() =>
                        setLocalFilters(prev => ({
                          ...prev,
                          sortBy: opt.value,
                        }))
                      }>
                      <Icon
                        name={opt.icon}
                        size={16}
                        color={
                          isSelected ? colors.primary : colors.textTertiary
                        }
                      />
                      <Text
                        style={[
                          styles.sortText,
                          {
                            color: isSelected
                              ? colors.primary
                              : colors.textSecondary,
                          },
                        ]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Footer buttons */}
          <View style={[styles.footer, {borderTopColor: colors.border}]}>
            <Button
              title="Reset"
              variant="outline"
              size="md"
              onPress={handleReset}
              style={{flex: 1}}
            />
            <View style={{width: Spacing.md}} />
            <Button
              title="Apply Filters"
              variant="primary"
              size="md"
              onPress={handleApply}
              style={{flex: 1}}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.light.overlay,
  },
  modalContent: {
    maxHeight: '88%',
    borderTopLeftRadius: Spacing.radiusXl,
    borderTopRightRadius: Spacing.radiusXl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.bold as any,
  },
  subtitle: {
    fontSize: FontSize.bodySmall,
    marginTop: Spacing.xxs,
  },
  closeBtn: {
    padding: Spacing.xxs,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionLabel: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold as any,
    marginBottom: Spacing.sm,
  },
  classificationRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  classChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    gap: Spacing.xs,
  },
  classDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  classText: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  priceTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  priceTypeChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
  },
  priceTypeText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  priceRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  priceInput: {
    flex: 1,
    height: 48,
    borderWidth: 1.5,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.bodyLarge,
  },
  priceDash: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.light as any,
  },
  radiusRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  radiusChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
  },
  radiusText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  sortList: {
    gap: Spacing.sm,
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    gap: Spacing.sm,
  },
  sortText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
  },
  footer: {
    flexDirection: 'row',
    padding: Spacing.lg,
    borderTopWidth: 1,
  },
});

export default SearchFilters;
