import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';

export interface PermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
}

export interface LocationPermissionResult {
  granted: boolean;
  location?: Location.LocationObject;
  error?: string;
}

export interface NotificationPermissionResult {
  granted: boolean;
  token?: string;
  error?: string;
}

/**
 * Request location permission and get current location
 */
export const requestLocationPermission = async (): Promise<LocationPermissionResult> => {
  try {
    // Check if location services are enabled
    const isLocationEnabled = await Location.hasServicesEnabledAsync();
    if (!isLocationEnabled) {
      Alert.alert(
        'Location Services Disabled',
        'Please enable location services in your device settings to use this feature.',
        [{ text: 'OK' }]
      );
      return { granted: false, error: 'Location services disabled' };
    }

    // Request foreground location permission
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    
    if (foregroundStatus !== 'granted') {
      Alert.alert(
        'Location Permission Required',
        'This app needs location access to show your current position on the map and find nearby vehicles.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'OK', style: 'default' }
        ]
      );
      return { granted: false, error: 'Location permission denied' };
    }

    // Request background location permission for better tracking
    if (Platform.OS === 'ios') {
      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
      if (backgroundStatus !== 'granted') {
        console.warn('Background location permission not granted, but foreground permission is sufficient for basic functionality');
      }
    }

    // Get current location
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    return { granted: true, location };
  } catch (error) {
    console.error('Error requesting location permission:', error);
    return { 
      granted: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
};

/**
 * Request notification permission
 */
export const requestNotificationPermission = async (): Promise<NotificationPermissionResult> => {
  try {
    // Check if notifications are supported (skip check for older versions)
    // Skip device support check for compatibility
    console.log('Proceeding with notification permission request');

    // Request notification permission
    const { status } = await Notifications.requestPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert(
        'Notification Permission',
        'Allow notifications to receive updates about your rides, driver arrivals, and trip status.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'OK', style: 'default' }
        ]
      );
      return { granted: false, error: 'Notification permission denied' };
    }

    // Get push notification token
    const token = await Notifications.getExpoPushTokenAsync();
    
    return { granted: true, token: token.data };
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return { 
      granted: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
};

/**
 * Check current location permission status
 */
export const checkLocationPermission = async (): Promise<PermissionStatus> => {
  try {
    const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
    return {
      granted: status === 'granted',
      canAskAgain,
      status,
    };
  } catch (error) {
    console.error('Error checking location permission:', error);
    return {
      granted: false,
      canAskAgain: false,
      status: 'unknown',
    };
  }
};

/**
 * Check current notification permission status
 */
export const checkNotificationPermission = async (): Promise<PermissionStatus> => {
  try {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    return {
      granted: status === 'granted',
      canAskAgain,
      status,
    };
  } catch (error) {
    console.error('Error checking notification permission:', error);
    return {
      granted: false,
      canAskAgain: false,
      status: 'unknown',
    };
  }
};

/**
 * Watch user location with permission check
 */
export const watchUserLocation = async (
  onLocationUpdate: (location: Location.LocationObject) => void,
  onError?: (error: any) => void
): Promise<Location.LocationSubscription | null> => {
  try {
    const permissionStatus = await checkLocationPermission();
    
    if (!permissionStatus.granted) {
      const result = await requestLocationPermission();
      if (!result.granted) {
        onError?.(new Error('Location permission not granted'));
        return null;
      }
    }

    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000, // Update every 5 seconds
        distanceInterval: 10, // Update every 10 meters
      },
      onLocationUpdate
    );

    return subscription;
  } catch (error) {
    console.error('Error watching user location:', error);
    onError?.(error);
    return null;
  }
};

/**
 * Get user's current location with permission check
 */
export const getCurrentUserLocation = async (): Promise<Location.LocationObject | null> => {
  try {
    const permissionStatus = await checkLocationPermission();
    
    if (!permissionStatus.granted) {
      const result = await requestLocationPermission();
      if (!result.granted || !result.location) {
        return null;
      }
      return result.location;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    return location;
  } catch (error) {
    console.error('Error getting current location:', error);
    return null;
  }
};

/**
 * Setup notification handlers
 */
export const setupNotificationHandlers = () => {
  // Configure notification behavior
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  // Handle notification received while app is in foreground
  const notificationListener = Notifications.addNotificationReceivedListener(notification => {
    console.log('Notification received:', notification);
  });

  // Handle notification response (when user taps on notification)
  const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
    console.log('Notification response:', response);
  });

  return {
    notificationListener,
    responseListener,
  };
};

/**
 * Send a test notification
 */
export const sendTestNotification = async (title: string, body: string) => {
  try {
    const permissionStatus = await checkNotificationPermission();
    
    if (!permissionStatus.granted) {
      const result = await requestNotificationPermission();
      if (!result.granted) {
        return false;
      }
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: null, // Send immediately
    });

    return true;
  } catch (error) {
    console.error('Error sending notification:', error);
    return false;
  }
};
