import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../../config/theme';

interface LoadingStateProps {
  message?: string;
  size?: 'small' | 'large';
  color?: string;
  showIcon?: boolean;
  iconName?: keyof typeof Ionicons.glyphMap;
}

export function LoadingState({ 
  message = 'Loading...', 
  size = 'large', 
  color = colors.primary,
  showIcon = true,
  iconName = 'refresh'
}: LoadingStateProps) {
  return (
    <View style={styles.container}>
      {showIcon && (
        <View style={styles.iconContainer}>
          <Ionicons name={iconName} size={32} color={color} />
        </View>
      )}
      <ActivityIndicator size={size} color={color} style={styles.spinner} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

interface SkeletonLoaderProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

export function SkeletonLoader({ 
  width = '100%', 
  height = 20, 
  borderRadius = 4,
  style 
}: SkeletonLoaderProps) {
  return (
    <View style={[
      styles.skeleton,
      { width, height, borderRadius },
      style
    ]} />
  );
}

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
  transparent?: boolean;
}

export function LoadingOverlay({ 
  visible, 
  message = 'Loading...', 
  transparent = false 
}: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <View style={[
      styles.overlay,
      transparent && styles.transparentOverlay
    ]}>
      <View style={styles.overlayContent}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.overlayMessage}>{message}</Text>
      </View>
    </View>
  );
}

interface PulseLoaderProps {
  size?: number;
  color?: string;
  duration?: number;
}

export function PulseLoader({ 
  size = 20, 
  color = colors.primary,
  duration = 1000 
}: PulseLoaderProps) {
  return (
    <View style={[
      styles.pulseContainer,
      { width: size, height: size }
    ]}>
      <View style={[
        styles.pulse,
        { 
          backgroundColor: color,
          width: size,
          height: size,
          borderRadius: size / 2
        }
      ]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  iconContainer: {
    marginBottom: spacing.md,
  },
  spinner: {
    marginBottom: spacing.md,
  },
  message: {
    fontSize: typography.fontSize.md,
    color: colors.gray600,
    textAlign: 'center',
  },
  skeleton: {
    backgroundColor: colors.gray200,
    opacity: 0.6,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  transparentOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  overlayContent: {
    backgroundColor: 'white',
    padding: spacing.xl,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  overlayMessage: {
    marginTop: spacing.md,
    fontSize: typography.fontSize.md,
    color: colors.gray700,
    textAlign: 'center',
  },
  pulseContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulse: {
    opacity: 0.6,
  },
});
