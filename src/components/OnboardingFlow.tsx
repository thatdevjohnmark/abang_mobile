import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import PermissionsScreen from '../screens/PermissionsScreen';
import AuthScreen from '../screens/AuthScreen';

interface OnboardingFlowProps {
  onComplete: () => void;
}

type OnboardingStep = 'splash' | 'onboarding' | 'permissions' | 'auth' | 'complete';

export default function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('splash');
  const [isLoading, setIsLoading] = useState(true);

  const checkOnboardingStatus = async () => {
    try {
      const hasCompletedOnboarding = await AsyncStorage.getItem('hasCompletedOnboarding');
      const hasCompletedPermissions = await AsyncStorage.getItem('hasCompletedPermissions');
      
      if (hasCompletedOnboarding && hasCompletedPermissions) {
        // User has completed onboarding, go directly to auth
        setCurrentStep('auth');
      } else if (hasCompletedOnboarding) {
        // User has seen onboarding but not permissions
        setCurrentStep('permissions');
      } else {
        // First time user, start with splash
        setCurrentStep('splash');
      }
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      // Default to splash screen on error
      setCurrentStep('splash');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkOnboardingStatus();
  }, []);

  const handleSplashFinish = () => {
    setCurrentStep('onboarding');
  };

  const handleOnboardingFinish = async () => {
    try {
      await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
      setCurrentStep('permissions');
    } catch (error) {
      console.error('Error saving onboarding status:', error);
      setCurrentStep('permissions');
    }
  };

  const handleOnboardingSkip = async () => {
    try {
      await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
      setCurrentStep('permissions');
    } catch (error) {
      console.error('Error saving onboarding status:', error);
      setCurrentStep('permissions');
    }
  };

  const handlePermissionsComplete = async () => {
    try {
      await AsyncStorage.setItem('hasCompletedPermissions', 'true');
      setCurrentStep('auth');
    } catch (error) {
      console.error('Error saving permissions status:', error);
      setCurrentStep('auth');
    }
  };

  const handlePermissionsSkip = async () => {
    try {
      await AsyncStorage.setItem('hasCompletedPermissions', 'skipped');
      setCurrentStep('auth');
    } catch (error) {
      console.error('Error saving permissions status:', error);
      setCurrentStep('auth');
    }
  };

  const handleAuthComplete = () => {
    setCurrentStep('complete');
    onComplete();
  };

  if (isLoading) {
    return <View style={styles.container} />;
  }

  switch (currentStep) {
    case 'splash':
      return <SplashScreen onFinish={handleSplashFinish} />;
    
    case 'onboarding':
      return (
        <OnboardingScreen
          onFinish={handleOnboardingFinish}
          onSkip={handleOnboardingSkip}
        />
      );
    
    case 'permissions':
      return (
        <PermissionsScreen
          onComplete={handlePermissionsComplete}
          onSkip={handlePermissionsSkip}
        />
      );
    
    case 'auth':
      return <AuthScreen />;
    
    case 'complete':
      return <View style={styles.container} />;
    
    default:
      return <SplashScreen onFinish={handleSplashFinish} />;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
