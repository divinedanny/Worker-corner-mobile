/**
 * WorkersCorner - Input Component
 * Text input with label, error, icon support, and secure text entry
 */

import React, {useState, forwardRef} from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  TouchableOpacity,
  ViewStyle,
  TextStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: string;
  rightIcon?: string;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  helperText?: string;
  isTextArea?: boolean;
}

const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      error,
      leftIcon,
      rightIcon,
      onRightIconPress,
      containerStyle,
      inputStyle,
      labelStyle,
      helperText,
      isTextArea = false,
      secureTextEntry,
      editable = true,
      ...textInputProps
    },
    ref,
  ) => {
    const colors = Colors.light;
    const [isFocused, setIsFocused] = useState(false);
    const [isPasswordVisible, setIsPasswordVisible] = useState(!secureTextEntry);

    const borderColor = error
      ? colors.error
      : isFocused
      ? colors.primary
      : colors.border;

    return (
      <View style={[styles.container, containerStyle]}>
        {label && (
          <Text style={[styles.label, {color: colors.textPrimary}, labelStyle]}>
            {label}
            {textInputProps.required && (
              <Text style={{color: colors.error}}> *</Text>
            )}
          </Text>
        )}
        <View
          style={[
            styles.inputContainer,
            {
              borderColor,
              backgroundColor: editable ? colors.surface : colors.gray100,
              minHeight: isTextArea ? 100 : Spacing.inputHeight,
            },
          ]}>
          {leftIcon && (
            <Icon
              name={leftIcon}
              size={20}
              color={isFocused ? colors.primary : colors.gray400}
              style={styles.leftIcon}
            />
          )}
          <TextInput
            ref={ref}
            style={[
              styles.input,
              {
                color: colors.textPrimary,
                fontSize: FontSize.bodyLarge,
                textAlignVertical: isTextArea ? 'top' : 'center',
              },
              inputStyle,
            ]}
            placeholderTextColor={colors.gray400}
            onFocus={e => {
              setIsFocused(true);
              textInputProps.onFocus?.(e);
            }}
            onBlur={e => {
              setIsFocused(false);
              textInputProps.onBlur?.(e);
            }}
            secureTextEntry={secureTextEntry && !isPasswordVisible}
            editable={editable}
            multiline={isTextArea}
            numberOfLines={isTextArea ? 4 : 1}
            {...textInputProps}
          />
          {secureTextEntry ? (
            <TouchableOpacity
              onPress={() => setIsPasswordVisible(!isPasswordVisible)}
              style={styles.rightIcon}>
              <Icon
                name={isPasswordVisible ? 'eye-off' : 'eye'}
                size={20}
                color={colors.gray400}
              />
            </TouchableOpacity>
          ) : (
            rightIcon && (
              <TouchableOpacity
                onPress={onRightIconPress}
                style={styles.rightIcon}>
                <Icon name={rightIcon} size={20} color={colors.gray400} />
              </TouchableOpacity>
            )
          )}
        </View>
        {helperText && !error && (
          <Text style={[styles.helper, {color: colors.textTertiary}]}>
            {helperText}
          </Text>
        )}
        {error && (
          <Text style={[styles.error, {color: colors.error}]}>{error}</Text>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium as any,
    marginBottom: Spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.md,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.sm,
    fontFamily: 'System',
  },
  leftIcon: {
    marginRight: Spacing.sm,
  },
  rightIcon: {
    marginLeft: Spacing.sm,
    padding: Spacing.xs,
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
});

export default Input;
