import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  ScrollView,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { colors, spacing, typography } from '../config/theme';
import { Button, Heading1, Heading2, BodyText } from '../components/ui';

const { width } = Dimensions.get('window');

interface OnboardingScreenProps {
  onFinish: () => void;
  onSkip: () => void;
}

interface OnboardingSlide {
  id: number;
  title: string;
  description: string;
  icon: string;
  color: string;
}

const onboardingSlides: OnboardingSlide[] = [
  {
    id: 1,
    title: 'Find Your Ride',
    description: 'Discover available vehicles near you with real-time location tracking and live updates.',
    icon: '🚗',
    color: colors.primary,
  },
  {
    id: 2,
    title: 'Smart Geofencing',
    description: 'Automatic boarding detection when you enter the vehicle zone. No more waiting in line!',
    icon: '📍',
    color: colors.success,
  },
  {
    id: 3,
    title: 'Track Your Journey',
    description: 'Monitor your trip in real-time with live location updates and estimated arrival times.',
    icon: '🗺️',
    color: colors.warning,
  },
  {
    id: 4,
    title: 'Safe & Reliable',
    description: 'Verified drivers and vehicles with comprehensive safety features and trip history.',
    icon: '🛡️',
    color: colors.error,
  },
];

export default function OnboardingScreen({ onFinish, onSkip }: OnboardingScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentSlide(slideIndex);
  };

  const handleNext = () => {
    if (currentSlide < onboardingSlides.length - 1) {
      const nextSlide = currentSlide + 1;
      scrollViewRef.current?.scrollTo({
        x: nextSlide * width,
        animated: true,
      });
      setCurrentSlide(nextSlide);
    } else {
      onFinish();
    }
  };

  const handleSkip = () => {
    onSkip();
  };

  const renderSlide = (slide: OnboardingSlide) => (
    <View key={slide.id} style={styles.slide}>
      <View style={styles.slideContent}>
        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: slide.color }]}>
          <View style={styles.icon}>
            <Heading1 style={styles.iconText}>{slide.icon}</Heading1>
          </View>
        </View>

        {/* Title */}
        <Heading1 style={styles.title}>{slide.title}</Heading1>

        {/* Description */}
        <BodyText style={styles.description}>{slide.description}</BodyText>
      </View>
    </View>
  );

  const renderPagination = () => (
    <View style={styles.pagination}>
      {onboardingSlides.map((_, index) => (
        <View
          key={index}
          style={[
            styles.paginationDot,
            {
              backgroundColor: index === currentSlide ? colors.primary : colors.textSecondary,
              width: index === currentSlide ? 24 : 8,
            },
          ]}
        />
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Skip button */}
      <View style={styles.skipContainer}>
        <Button
          title="Skip"
          onPress={handleSkip}
          variant="ghost"
          size="small"
        />
      </View>

      {/* Slides */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
      >
        {onboardingSlides.map(renderSlide)}
      </ScrollView>

      {/* Pagination */}
      {renderPagination()}

      {/* Action buttons */}
      <View style={styles.actionContainer}>
        <Button
          title={currentSlide === onboardingSlides.length - 1 ? 'Get Started' : 'Next'}
          onPress={handleNext}
          fullWidth
          style={styles.actionButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  skipContainer: {
    position: 'absolute',
    top: 60,
    right: spacing.lg,
    zIndex: 1,
  },
  scrollView: {
    flex: 1,
  },
  slide: {
    width,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  slideContent: {
    alignItems: 'center',
    maxWidth: 320,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xxl,
    shadowColor: colors.black,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  icon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 40,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.lg,
    color: colors.textPrimary,
  },
  description: {
    textAlign: 'center',
    lineHeight: 24,
    color: colors.textSecondary,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  paginationDot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  actionContainer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  actionButton: {
    marginTop: spacing.lg,
  },
});
