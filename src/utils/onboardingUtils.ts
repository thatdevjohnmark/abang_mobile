import AsyncStorage from '@react-native-async-storage/async-storage';

export const resetOnboarding = async () => {
  try {
    await AsyncStorage.removeItem('hasCompletedOnboarding');
    await AsyncStorage.removeItem('hasCompletedPermissions');
    console.log('Onboarding reset successfully');
  } catch (error) {
    console.error('Error resetting onboarding:', error);
  }
};

export const getOnboardingStatus = async () => {
  try {
    const hasCompletedOnboarding = await AsyncStorage.getItem('hasCompletedOnboarding');
    const hasCompletedPermissions = await AsyncStorage.getItem('hasCompletedPermissions');
    
    return {
      hasCompletedOnboarding: hasCompletedOnboarding === 'true',
      hasCompletedPermissions: hasCompletedPermissions === 'true',
    };
  } catch (error) {
    console.error('Error getting onboarding status:', error);
    return {
      hasCompletedOnboarding: false,
      hasCompletedPermissions: false,
    };
  }
};

export const setOnboardingComplete = async () => {
  try {
    await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
    await AsyncStorage.setItem('hasCompletedPermissions', 'true');
    console.log('Onboarding marked as complete');
  } catch (error) {
    console.error('Error setting onboarding complete:', error);
  }
};
