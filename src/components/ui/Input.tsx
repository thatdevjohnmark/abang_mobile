import React, { useState } from 'react';
import {
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    TextStyle,
    View,
    ViewStyle,
} from 'react-native';
import { borderRadius, brand, colors, spacing, typography } from '../../config/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
  required?: boolean;
}

export default function Input({
  label,
  error,
  containerStyle,
  inputStyle,
  labelStyle,
  errorStyle,
  required = false,
  ...textInputProps
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);

  const getInputStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      backgroundColor: brand.input.backgroundColor,
      borderColor: brand.input.borderColor,
      color: brand.input.textColor,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.input,
      fontSize: typography.fontSize.body,
      borderWidth: 0.5,
      minHeight: 44, // Apple's minimum touch target
      fontFamily: typography.fontFamily.system,
      ...brand.input.shadow,
    };

    const focusStyle: ViewStyle = isFocused ? {
      borderColor: brand.input.focusBorderColor,
      borderWidth: 1,
    } : {};

    const errorStyle: ViewStyle = error ? {
      borderColor: colors.error,
      borderWidth: 1,
    } : {};

    return {
      ...baseStyle,
      ...focusStyle,
      ...errorStyle,
      ...inputStyle,
    };
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[styles.label, labelStyle]}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
      )}
      
      <TextInput
        style={getInputStyle()}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholderTextColor={brand.input.placeholderColor}
        {...textInputProps}
      />
      
      {error && (
        <Text style={[styles.error, errorStyle]}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.footnote,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    fontWeight: typography.fontWeight.medium,
    fontFamily: typography.fontFamily.system,
  },
  required: {
    color: colors.error,
  },
  error: {
    ...typography.footnote,
    color: colors.error,
    marginTop: spacing.xs,
    fontFamily: typography.fontFamily.system,
  },
});
