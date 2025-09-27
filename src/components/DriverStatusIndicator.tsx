import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { BodyText } from './ui';

interface DriverStatusIndicatorProps {
  status: 'available' | 'on_trip' | 'offline';
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
  animated?: boolean;
}

const DriverStatusIndicator: React.FC<DriverStatusIndicatorProps> = ({
  status,
  size = 'medium',
  showText = true,
  animated = true,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (animated && status === 'available') {
      // Start pulse animation for available status
      const startPulse = () => {
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.2,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
          ])
        ).start();
      };

      startPulse();
    } else if (animated && status === 'on_trip') {
      // Start scale animation for on_trip status
      const startScale = () => {
        Animated.loop(
          Animated.sequence([
            Animated.timing(scaleAnim, {
              toValue: 1.1,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
              toValue: 1,
              duration: 800,
              useNativeDriver: true,
            }),
          ])
        ).start();
      };

      startScale();
    }
  }, [status, animated, pulseAnim, scaleAnim]);

  const getStatusConfig = () => {
    switch (status) {
      case 'available':
        return {
          color: colors.success,
          icon: 'checkmark-circle',
          text: 'Available',
          bgColor: colors.success + '20', // 20% opacity
        };
      case 'on_trip':
        return {
          color: colors.primary,
          icon: 'car',
          text: 'On Trip',
          bgColor: colors.primary + '20',
        };
      case 'offline':
        return {
          color: colors.gray5,
          icon: 'pause-circle',
          text: 'Offline',
          bgColor: colors.gray5 + '20',
        };
      default:
        return {
          color: colors.gray5,
          icon: 'help-circle',
          text: 'Unknown',
          bgColor: colors.gray5 + '20',
        };
    }
  };

  const getSizeConfig = () => {
    switch (size) {
      case 'small':
        return {
          containerSize: 24,
          dotSize: 8,
          fontSize: typography.fontSize.caption2,
          padding: spacing.xs,
        };
      case 'large':
        return {
          containerSize: 48,
          dotSize: 16,
          fontSize: typography.fontSize.body,
          padding: spacing.md,
        };
      default: // medium
        return {
          containerSize: 32,
          dotSize: 12,
          fontSize: typography.fontSize.caption1,
          padding: spacing.sm,
        };
    }
  };

  const statusConfig = getStatusConfig();
  const sizeConfig = getSizeConfig();

  const animatedStyle = status === 'available' 
    ? { transform: [{ scale: pulseAnim }] }
    : status === 'on_trip'
    ? { transform: [{ scale: scaleAnim }] }
    : {};

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.statusContainer,
          {
            backgroundColor: statusConfig.bgColor,
            padding: sizeConfig.padding,
            borderRadius: borderRadius.full,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 2,
            elevation: 1,
          },
          animatedStyle,
        ]}
      >
        <View
          style={[
            styles.statusDot,
            {
              backgroundColor: statusConfig.color,
              width: sizeConfig.dotSize,
              height: sizeConfig.dotSize,
              borderRadius: sizeConfig.dotSize / 2,
              shadowColor: '#000000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 2,
            elevation: 1,
            },
          ]}
        />
        {showText && (
          <BodyText
            style={[
              styles.statusText,
              {
                fontSize: sizeConfig.fontSize,
                color: statusConfig.color,
                marginLeft: spacing.xs,
              },
            ]}
          >
            {statusConfig.text}
          </BodyText>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  statusDot: {
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1,
  },
  statusText: {
    fontWeight: typography.fontWeight.semibold,
  },
});

export default DriverStatusIndicator;
