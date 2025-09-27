import React from 'react';
import {
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { borderRadius as borderRadiusTheme, brand, spacing } from '../../config/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: 'none' | 'small' | 'medium' | 'large';
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'card';
  backgroundColor?: string;
  borderRadius?: 'sm' | 'md' | 'lg' | 'xl' | 'card';
}

export default function Card({
  children,
  style,
  padding = 'medium',
  shadow = 'card',
  backgroundColor = brand.card.backgroundColor,
  borderRadius = 'card',
}: CardProps) {
  const getPaddingStyle = (): ViewStyle => {
    const paddingStyles = {
      none: {},
      small: { padding: spacing.sm },
      medium: { padding: spacing.md },
      large: { padding: spacing.lg },
    };
    return paddingStyles[padding];
  };

  const getShadowStyle = (): ViewStyle => {
    if (shadow === 'none') return {};
    
    const shadowStyles = {
      sm: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
      },
      md: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      },
      lg: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
      },
      card: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      },
    };
    
    return shadowStyles[shadow] || shadowStyles.card;
  };

  const getBorderRadiusStyle = (): ViewStyle => {
    return {
      borderRadius: borderRadius === 'card' ? borderRadiusTheme.card : borderRadiusTheme[borderRadius],
    };
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          ...getPaddingStyle(),
          ...getShadowStyle(),
          ...getBorderRadiusStyle(),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 0.5,
    borderColor: brand.card.borderColor,
  },
});
