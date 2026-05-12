/**
 * WorkersCorner - ClassificationDropdown Component
 * First dropdown in the cascading taxonomy: PRIMARY, SECONDARY, TERTIARY
 */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import Dropdown, {DropdownOption} from '@components/common/Dropdown';
import {Classification} from '@constants/classifications';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';

// Classification options - static
const classificationOptions: DropdownOption[] = [
  {label: 'Primary (Domestic)', value: Classification.PRIMARY, description: 'Domestic workers, household help, gardening, cleaning'},
  {label: 'Secondary (Professional)', value: Classification.SECONDARY, description: 'Skilled trades: plumbing, electrical, carpentry, etc.'},
  {label: 'Tertiary (Executive)', value: Classification.TERTIARY, description: 'Executive services: consulting, project management, specialized professional services'},
];

interface ClassificationDropdownProps {
  selectedValue?: string | null;
  onSelect: (classification: Classification) => void;
  error?: string;
  disabled?: boolean;
}

const ClassificationDropdown: React.FC<ClassificationDropdownProps> = ({
  selectedValue,
  onSelect,
  error,
  disabled = false,
}) => {
  const handleSelect = (option: DropdownOption) => {
    onSelect(option.value as Classification);
  };

  return (
    <View style={styles.container}>
      <Dropdown
        label="Classification *"
        placeholder="Select classification"
        options={classificationOptions}
        selectedValue={selectedValue}
        onSelect={handleSelect}
        error={error}
        disabled={disabled}
        searchable={false}
        helperText="This determines your service category and role options"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
});

export default ClassificationDropdown;
