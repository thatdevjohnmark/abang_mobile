import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../api/supabase';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp: number;
}

interface UseLocationTrackingOptions {
  enabled: boolean;
  tripId?: string;
  vehicleId?: string;
  userId?: string;
  updateInterval?: number; // in milliseconds
  accuracyThreshold?: number; // in meters
}

export const useLocationTracking = (options: UseLocationTrackingOptions) => {
  const {
    enabled,
    tripId,
    vehicleId,
    userId,
    updateInterval = 10000, // 10 seconds
    accuracyThreshold = 50, // 50 meters
  } = options;

  const [location, setLocation] = useState<LocationData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastLocationRef = useRef<LocationData | null>(null);

  useEffect(() => {
    if (enabled) {
      startTracking();
    } else {
      stopTracking();
    }

    return () => {
      stopTracking();
    };
  }, [enabled]);

  const requestPermissions = async (): Promise<boolean> => {
    try {
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
      
      const granted = foregroundStatus === 'granted' && backgroundStatus === 'granted';
      setPermissionGranted(granted);
      
      if (!granted) {
        setError('Location permissions not granted');
      }
      
      return granted;
    } catch (err) {
      setError('Failed to request location permissions');
      return false;
    }
  };

  const getCurrentLocation = async (): Promise<LocationData | null> => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 10,
      });

      const locationData: LocationData = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || undefined,
        timestamp: Date.now(),
      };

      // Check if location is accurate enough
      if (locationData.accuracy && locationData.accuracy > accuracyThreshold) {
        console.warn('Location accuracy is low:', locationData.accuracy);
      }

      return locationData;
    } catch (err) {
      console.error('Error getting current location:', err);
      setError('Failed to get current location');
      return null;
    }
  };

  const updateLocationInDatabase = async (locationData: LocationData) => {
    if (!tripId || !vehicleId || !userId) return;

    try {
      // Update vehicle location
      const { error: vehicleError } = await supabase
        .from('vehicles')
        .update({
          current_latitude: locationData.latitude,
          current_longitude: locationData.longitude,
          updated_at: new Date().toISOString(),
        })
        .eq('id', vehicleId);

      if (vehicleError) {
        console.error('Error updating vehicle location:', vehicleError);
      }

      // Store location history
      const { error: locationError } = await supabase
        .from('locations')
        .insert({
          trip_id: tripId,
          vehicle_id: vehicleId,
          user_id: userId,
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          recorded_at: new Date().toISOString(),
        });

      if (locationError) {
        console.error('Error storing location history:', locationError);
      }
    } catch (err) {
      console.error('Error updating location in database:', err);
    }
  };

  const shouldUpdateLocation = (newLocation: LocationData): boolean => {
    if (!lastLocationRef.current) return true;

    const lastLocation = lastLocationRef.current;
    
    // Calculate distance between locations
    const distance = calculateDistance(
      lastLocation.latitude,
      lastLocation.longitude,
      newLocation.latitude,
      newLocation.longitude
    );

    // Update if moved more than 10 meters or 30 seconds have passed
    const timeDiff = newLocation.timestamp - lastLocation.timestamp;
    return distance > 10 || timeDiff > 30000;
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  };

  const startTracking = async () => {
    if (isTracking) return;

    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    setIsTracking(true);
    setError(null);

    // Get initial location
    const initialLocation = await getCurrentLocation();
    if (initialLocation) {
      setLocation(initialLocation);
      lastLocationRef.current = initialLocation;
      await updateLocationInDatabase(initialLocation);
    }

    // Set up interval for continuous tracking
    intervalRef.current = setInterval(async () => {
      const newLocation = await getCurrentLocation();
      if (newLocation && shouldUpdateLocation(newLocation)) {
        setLocation(newLocation);
        lastLocationRef.current = newLocation;
        await updateLocationInDatabase(newLocation);
      }
    }, updateInterval);
  };

  const stopTracking = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsTracking(false);
  };

  const getLocationOnce = async (): Promise<LocationData | null> => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return null;

    return await getCurrentLocation();
  };

  return {
    location,
    isTracking,
    error,
    permissionGranted,
    startTracking,
    stopTracking,
    getLocationOnce,
  };
};
