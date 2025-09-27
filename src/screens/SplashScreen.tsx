import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { colors, typography, spacing } from '../config/theme';
import { Heading1, BodyText } from '../components/ui';

const { width, height } = Dimensions.get('window');

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const fadeAnim = new Animated.Value(0);
  const scaleAnim = new Animated.Value(0.8);
  const slideAnim = new Animated.Value(50);

  useEffect(() => {
    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto navigate after 3 seconds
    const timer = setTimeout(() => {
      onFinish();
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      {/* Background gradient effect */}
      <View style={styles.backgroundGradient} />
      
      {/* Logo/Brand section */}
      <Animated.View
        style={[
          styles.brandSection,
          {
            opacity: fadeAnim,
            transform: [
              { scale: scaleAnim },
              { translateY: slideAnim },
            ],
          },
        ]}
      >
        {/* App Icon/Logo placeholder */}
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <Heading1 color={colors.white} style={styles.logoText}>
              A
            </Heading1>
          </View>
        </View>

        {/* Brand name */}
        <Heading1 color={colors.white} style={styles.brandName}>
          Abang
        </Heading1>

        {/* Tagline */}
        <BodyText color={colors.white} style={styles.tagline}>
          Smart Ride Sharing
        </BodyText>
      </Animated.View>

      {/* Loading indicator */}
      <Animated.View
        style={[
          styles.loadingSection,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        <View style={styles.loadingDots}>
          <Animated.View style={[styles.dot, styles.dot1]} />
          <Animated.View style={[styles.dot, styles.dot2]} />
          <Animated.View style={[styles.dot, styles.dot3]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.primary,
    // Add gradient effect with overlay
    opacity: 0.9,
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: spacing.xxl * 2,
  },
  logoContainer: {
    marginBottom: spacing.xl,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  logoText: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.primary,
  },
  brandName: {
    fontSize: 36,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 16,
    opacity: 0.9,
    textAlign: 'center',
  },
  loadingSection: {
    position: 'absolute',
    bottom: 100,
    alignItems: 'center',
  },
  loadingDots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
    marginHorizontal: 4,
    opacity: 0.6,
  },
  dot1: {
    // Animation will be added for loading effect
  },
  dot2: {
    // Animation will be added for loading effect
  },
  dot3: {
    // Animation will be added for loading effect
  },
});
