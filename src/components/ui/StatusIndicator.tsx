import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, typography, borderRadius, spacing, brand } from '../../config/theme';

interface StatusIndicatorProps {
  status: 'online' | 'offline' | 'pending' | 'active' | 'success' | 'warning' | 'error';
  label?: string;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
  style?: ViewStyle;
}

export default function StatusIndicator({
  status,
  label,
  size = 'medium',
  showLabel = true,
  style,
}: StatusIndicatorProps) {
  const getStatusColor = (): string => {
    const statusColors = {
      online: brand.status.online,
      offline: brand.status.offline,
      pending: brand.status.pending,
      active: brand.status.active,
      success: colors.success,
      warning: colors.warning,
      error: colors.error,
    };
    return statusColors[status];
  };

  const getSizeStyle = (): ViewStyle => {
    const sizeStyles = {
      small: {
        width: 8,
        height: 8,
      },
      medium: {
        width: 12,
        height: 12,
      },
      large: {
        width: 16,
        height: 16,
      },
    };
    return sizeStyles[size];
  };

  const getLabelStyle = (): any => {
    const sizeStyles = {
      small: {
        fontSize: typography.fontSize.xs,
        marginLeft: spacing.xs,
      },
      medium: {
        fontSize: typography.fontSize.sm,
        marginLeft: spacing.sm,
      },
      large: {
        fontSize: typography.fontSize.md,
        marginLeft: spacing.sm,
      },
    };
    return sizeStyles[size];
  };

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.indicator,
          {
            backgroundColor: getStatusColor(),
            ...getSizeStyle(),
          },
        ]}
      />
      {showLabel && (label || status) && (
        <Text
          style={[
            styles.label,
            {
              color: colors.textSecondary,
              ...getLabelStyle(),
            },
          ]}
        >
          {label || status.charAt(0).toUpperCase() + status.slice(1)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  indicator: {
    borderRadius: borderRadius.full,
  },
  label: {
    fontFamily: typography.fontFamily.body,
    fontWeight: typography.fontWeight.medium,
  },
});
