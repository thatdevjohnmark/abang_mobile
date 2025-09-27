import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import LoadingScreen from './src/components/LoadingScreen';
import OnboardingFlow from './src/components/OnboardingFlow';
import { AuthProvider, useAuth } from './src/hooks/useAuth';
import AppNavigator from './src/navigation/AppNavigator';
import GlobalStyles from './src/styles/GlobalStyles';
import { setupDeepLinking } from './src/utils/deepLinking';
import { getOnboardingStatus } from './src/utils/onboardingUtils';
import { testSupabaseConnection } from './src/utils/testConnection';

function AppContent() {
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Test Supabase connection on app start
        const testConnection = async () => {
          await testSupabaseConnection();
        };
        
        await testConnection();
        
        // Set up deep linking for email confirmation
        const subscription = setupDeepLinking();
        
        // Check onboarding status
        try {
          const onboardingStatus = await getOnboardingStatus();
          setShowOnboarding(!onboardingStatus.hasCompletedOnboarding);
        } catch (onboardingError) {
          console.error('Onboarding check error:', onboardingError);
          // If there's an error, default to showing onboarding
          setShowOnboarding(true);
        }
        
        return () => {
          subscription?.remove();
        };
      } catch (error) {
        console.error('App initialization error:', error);
        // If there's an error, default to showing onboarding
        setShowOnboarding(true);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Update onboarding state when user authentication changes
  useEffect(() => {
    if (user && !authLoading) {
      // If user is authenticated, skip onboarding
      setShowOnboarding(false);
    }
  }, [user, authLoading]);

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  // Show loading while initializing
  if (isLoading || authLoading) {
    return <LoadingScreen message="Initializing app..." />;
  }

  // If user is authenticated, go directly to app
  if (user) {
    return <AppNavigator />;
  }

  // Show onboarding for new users
  if (showOnboarding) {
    return <OnboardingFlow onComplete={handleOnboardingComplete} />;
  }

  // Default to app navigator (this shouldn't be reached)
  return <AppNavigator />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="auto" />
        <GlobalStyles />
        <AppContent />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
