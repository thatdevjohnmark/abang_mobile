import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from './useAuth';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp: Date;
}

interface PassengerLocationTrackingOptions {
  tripId?: string;
  isActive?: boolean;
  updateInterval?: number; // in milliseconds
}

export function usePassengerLocationTracking({
  tripId,
  isActive = false,
  updateInterval = 10000 // 10 seconds
}: PassengerLocationTrackingOptions) {
  const { user } = useAuth();
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watchIdRef = useRef<Location.LocationSubscription | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Start location tracking
  const startTracking = async () => {
    try {
      setError(null);
      
      // Request permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Location permission not granted');
      }

      // Get initial location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const locationData: LocationData = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || undefined,
        timestamp: new Date(location.timestamp),
      };

      setCurrentLocation(locationData);

      // Start watching location changes
      watchIdRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: updateInterval,
          distanceInterval: 10, // Update every 10 meters
        },
        (location) => {
          const newLocationData: LocationData = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy || undefined,
            timestamp: new Date(location.timestamp),
          };
          setCurrentLocation(newLocationData);
        }
      );

      setIsTracking(true);

      // Start periodic database updates if tripId is provided
      if (tripId && user) {
        intervalRef.current = setInterval(async () => {
          await updateLocationInDatabase(locationData, tripId, user.id);
        }, updateInterval);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start location tracking');
      setIsTracking(false);
    }
  };

  // Stop location tracking
  const stopTracking = () => {
    if (watchIdRef.current) {
      watchIdRef.current.remove();
      watchIdRef.current = null;
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    setIsTracking(false);
  };

  // Update location in database
  const updateLocationInDatabase = async (
    location: LocationData,
    tripId: string,
    userId: string
  ) => {
    try {
      const { error } = await supabase
        .from('locations')
        .insert({
          trip_id: tripId,
          user_id: userId,
          latitude: location.latitude,
          longitude: location.longitude,
          recorded_at: location.timestamp.toISOString(),
        });

      if (error) {
        console.error('Error updating location in database:', error);
      }
    } catch (err) {
      console.error('Failed to update location in database:', err);
    }
  };

  // Auto-start/stop based on isActive prop
  useEffect(() => {
    if (isActive && !isTracking) {
      startTracking();
    } else if (!isActive && isTracking) {
      stopTracking();
    }

    return () => {
      stopTracking();
    };
  }, [isActive]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, []);

  return {
    currentLocation,
    isTracking,
    error,
    startTracking,
    stopTracking,
  };
}
