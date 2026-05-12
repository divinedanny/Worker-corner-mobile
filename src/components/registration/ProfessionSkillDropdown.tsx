/**
 * WorkersCorner - ProfessionSkillDropdown Component
 * Third dropdown in cascading taxonomy: populated based on industry from API
 * Dynamic label: "Profession" for Secondary/Tertiary, "Skills" for Primary
 */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import Dropdown, {DropdownOption} from '@components/common/Dropdown';
import {Classification, getProfessionSkillLabel} from '@constants/classifications';
import {Spacing} from '@constants/spacing';

interface ProfessionSkillDropdownProps {
  options: DropdownOption[];
  selectedValue?: string | null;
  onSelect: (professionSkillId: string) => void;
  error?: string;
  disabled?: boolean;
  loading?: boolean;
  classification?: Classification | null;
  industryTypeId?: string | null;
}

const ProfessionSkillDropdown: React.FC<ProfessionSkillDropdownProps> = ({
  options,
  selectedValue,
  onSelect,
  error,
  disabled = false,
  loading = false,
  classification,
  industryTypeId,
}) => {
  const label = classification
    ? getProfessionSkillLabel(classification)
    : 'Profession / Skills';

  const getPlaceholder = () => {
    if (!classification) return 'Select classification first';
    if (!industryTypeId) return 'Select industry type first';
    if (loading) return `Loading ${label.toLowerCase()}...`;
    return `Select ${label.toLowerCase()}`;
  };

  const handleSelect = (option: DropdownOption) => {
    onSelect(option.value);
  };

  const isDisabled = disabled || !classification || !industryTypeId;

  return (
    <View style={styles.container}>
      <Dropdown
        label={`${label} *`}
        placeholder={getPlaceholder()}
        options={options}
        selectedValue={selectedValue}
        onSelect={handleSelect}
        error={error}
        disabled={isDisabled}
        loading={loading}
        searchable={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
});

export default ProfessionSkillDropdown;
