/**
 * WorkersCorner - IndustryTypeDropdown Component
 * Second dropdown in cascading taxonomy: populated based on classification from API
 */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import Dropdown, {DropdownOption} from '@components/common/Dropdown';
import {Classification} from '@constants/classifications';
import {Spacing} from '@constants/spacing';

interface IndustryTypeDropdownProps {
  options: DropdownOption[];
  selectedValue?: string | null;
  onSelect: (industryTypeId: string) => void;
  error?: string;
  disabled?: boolean;
  loading?: boolean;
  classification?: Classification | null;
}

const IndustryTypeDropdown: React.FC<IndustryTypeDropdownProps> = ({
  options,
  selectedValue,
  onSelect,
  error,
  disabled = false,
  loading = false,
  classification,
}) => {
  const getPlaceholder = () => {
    if (!classification) return 'Select classification first';
    if (loading) return 'Loading industries...';
    return 'Select industry type';
  };

  const handleSelect = (option: DropdownOption) => {
    onSelect(option.value);
  };

  const isDisabled = disabled || !classification;

  return (
    <View style={styles.container}>
      <Dropdown
        label="Industry Type *"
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

export default IndustryTypeDropdown;
