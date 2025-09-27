import React from 'react';
import {
    ActivityIndicator,
    Text,
    TextStyle,
    TouchableOpacity,
    ViewStyle
} from 'react-native';
import { borderRadius, brand, colors, spacing, typography } from '../../config/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'ghost' | 'outline';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle | ViewStyle[];
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
  fullWidth = false,
}: ButtonProps) {
  const getButtonStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: borderRadius.button,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
    };

    // Apple-style size styles
    const sizeStyles = {
      small: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        minHeight: 32,
      },
      medium: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        minHeight: 44, // Apple's minimum touch target
      },
      large: {
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.lg,
        minHeight: 50,
      },
    };

    // Apple-style variant styles
    const variantStyles = {
      primary: {
        backgroundColor: brand.button.primary.backgroundColor,
        borderColor: brand.button.primary.borderColor,
        borderWidth: 0,
        ...brand.button.primary.shadow,
      },
      secondary: {
        backgroundColor: brand.button.secondary.backgroundColor,
        borderColor: brand.button.secondary.borderColor,
        borderWidth: 0.5,
        ...brand.button.secondary.shadow,
      },
      tertiary: {
        backgroundColor: brand.button.tertiary.backgroundColor,
        borderColor: brand.button.tertiary.borderColor,
        borderWidth: 0,
        ...brand.button.tertiary.shadow,
      },
      destructive: {
        backgroundColor: brand.button.destructive.backgroundColor,
        borderColor: brand.button.destructive.borderColor,
        borderWidth: 0,
        ...brand.button.destructive.shadow,
      },
      ghost: {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        borderWidth: 0,
        shadowOpacity: 0,
        elevation: 0,
      },
      outline: {
        backgroundColor: 'transparent',
        borderColor: colors.primary,
        borderWidth: 1,
        shadowOpacity: 0,
        elevation: 0,
      },
    };

    // Disabled styles
    const disabledStyle: ViewStyle = disabled || loading ? {
      backgroundColor: colors.gray4,
      borderColor: colors.gray4,
      shadowOpacity: 0,
      elevation: 0,
    } : {};

    // Full width
    const fullWidthStyle: ViewStyle = fullWidth ? { width: '100%' } : {};

    return {
      ...baseStyle,
      ...sizeStyles[size],
      ...variantStyles[variant],
      ...disabledStyle,
      ...fullWidthStyle,
      ...style,
    };
  };

  const getTextStyle = (): TextStyle => {
    const baseStyle: TextStyle = {
      fontWeight: typography.fontWeight.semibold,
      textAlign: 'center',
    };

    // Apple-style size styles
    const sizeStyles = {
      small: {
        fontSize: typography.fontSize.footnote,
      },
      medium: {
        fontSize: typography.fontSize.body,
      },
      large: {
        fontSize: typography.fontSize.headline,
      },
    };

    // Variant text colors
    const variantTextColors = {
      primary: brand.button.primary.textColor,
      secondary: brand.button.secondary.textColor,
      tertiary: brand.button.tertiary.textColor,
      destructive: brand.button.destructive.textColor,
      ghost: colors.primary,
      outline: colors.primary,
    };

    // Disabled text color
    const disabledTextColor = disabled || loading ? colors.white : variantTextColors[variant];

    return {
      ...baseStyle,
      ...sizeStyles[size],
      color: disabledTextColor,
      fontFamily: typography.fontFamily.system,
      ...textStyle,
    };
  };

  return (
    <TouchableOpacity
      style={getButtonStyle()}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.6}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={disabled ? colors.white : colors.white}
          style={{ marginRight: spacing.sm }}
        />
      ) : null}
      <Text style={getTextStyle()}>
        {loading ? 'Loading...' : title}
      </Text>
    </TouchableOpacity>
  );
}
