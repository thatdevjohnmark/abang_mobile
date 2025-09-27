import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import {
    Animated,
    Dimensions,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { colors, spacing, typography } from '../config/theme';

const { width, height } = Dimensions.get('window');

interface PassengerLoadingScreenProps {
  message?: string;
}

export default function PassengerLoadingScreen({ 
  message = 'Finding your perfect ride...' 
}: PassengerLoadingScreenProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Start entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Start rotation animation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      })
    ).start();

    // Start pulse animation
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
  }, []);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <Animated.View 
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Logo/Icon */}
        <Animated.View 
          style={[
            styles.logoContainer,
            {
              transform: [
                { scale: pulseAnim },
                { rotate: rotation }
              ],
            },
          ]}
        >
          <View style={styles.logo}>
            <Ionicons name="car" size={48} color={colors.primary} />
          </View>
        </Animated.View>

        {/* App Name */}
        <Text style={styles.appName}>Abang</Text>
        <Text style={styles.tagline}>Your ride, your way</Text>

        {/* Loading Message */}
        <View style={styles.messageContainer}>
          <Text style={styles.message}>{message}</Text>
          
          {/* Loading Dots */}
          <View style={styles.dotsContainer}>
            <Animated.View style={[styles.dot, { opacity: pulseAnim }]} />
            <Animated.View style={[styles.dot, { opacity: pulseAnim }]} />
            <Animated.View style={[styles.dot, { opacity: pulseAnim }]} />
          </View>
        </View>

        {/* Features */}
        <View style={styles.featuresContainer}>
          <View style={styles.feature}>
            <Ionicons name="location" size={20} color={colors.success} />
            <Text style={styles.featureText}>Real-time tracking</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="shield-checkmark" size={20} color={colors.success} />
            <Text style={styles.featureText}>Safe & secure</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="flash" size={20} color={colors.success} />
            <Text style={styles.featureText}>Quick booking</Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  logoContainer: {
    marginBottom: spacing.xl,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.primary + '40',
  },
  appName: {
    fontSize: 48,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.sm,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl * 2,
    fontStyle: 'italic',
  },
  messageContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl * 2,
  },
  message: {
    fontSize: typography.fontSize.title3,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    fontWeight: typography.fontWeight.medium,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  featuresContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    maxWidth: 300,
  },
  feature: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  featureText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
