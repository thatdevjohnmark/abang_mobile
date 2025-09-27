import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../api/supabase';
import { useAuth } from './useAuth';

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp: Date;
}

export interface UseLiveLocationOptions {
  enabled?: boolean;
  updateInterval?: number; // milliseconds
  distanceInterval?: number; // meters
  accuracy?: Location.Accuracy;
  isVisible?: boolean; // Whether to share location with others
}

export interface UseLiveLocationReturn {
  currentLocation: LocationData | null;
  isTracking: boolean;
  error: string | null;
  isVisible: boolean;
  startTracking: () => Promise<void>;
  stopTracking: () => void;
  toggleVisibility: () => Promise<void>;
  hasPermission: boolean;
}

export function useLiveLocation(options: UseLiveLocationOptions = {}): UseLiveLocationReturn {
  const {
    enabled = false,
    updateInterval = 5000, // 5 seconds
    distanceInterval = 5, // 5 meters
    accuracy = Location.Accuracy.High,
    isVisible: initialIsVisible = true
  } = options;

  const { user } = useAuth();
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(initialIsVisible);
  const [hasPermission, setHasPermission] = useState(false);

  const watchIdRef = useRef<Location.LocationSubscription | null>(null);
  const lastLocationRef = useRef<LocationData | null>(null);

  // Request location permissions
  const requestPermissions = async (): Promise<boolean> => {
    try {
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      
      if (foregroundStatus !== 'granted') {
        setError('Location permission not granted');
        setHasPermission(false);
        return false;
      }

      // Request background permissions for continuous tracking
      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
      
      if (backgroundStatus !== 'granted') {
        console.warn('Background location permission not granted - tracking may be limited');
      }

      setHasPermission(true);
      setError(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request permissions');
      setHasPermission(false);
      return false;
    }
  };

  // Update location in database
  const updateLocationInDatabase = async (location: LocationData) => {
    if (!user?.id) return;

    try {
      const isDriver = user.profile?.role === 'driver';
      const isAdminOrOperator = user.profile?.role === 'admin' || user.profile?.role === 'operator';
      
      // Only drivers should share their location (admin/operator don't need to share their location)
      if (isDriver && !isAdminOrOperator) {
        // Get active trip info for driver
        const { data: activeTrip } = await supabase
          .from('trips')
          .select('id, vehicle_id')
          .eq('driver_id', user.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        // Store location in locations table for real-time sharing and trip history
        if (activeTrip?.id) {
          const { error: locationError } = await supabase
            .from('locations')
            .insert({
              trip_id: activeTrip.id,
              vehicle_id: activeTrip.vehicle_id,
              user_id: user.id,
              latitude: location.latitude,
              longitude: location.longitude,
              recorded_at: new Date().toISOString(),
              is_visible: true
            });

          if (locationError) {
            console.error('Error updating trip location:', locationError);
          } else {
            console.log('📍 Driver location updated:', {
              latitude: location.latitude,
              longitude: location.longitude,
              trip_id: activeTrip.id,
              vehicle_id: activeTrip.vehicle_id,
              timestamp: new Date().toISOString()
            });
          }
        } else {
          // If no active trip, still store location for real-time sharing
          const { error: locationError } = await supabase
            .from('locations')
            .insert({
              user_id: user.id,
              latitude: location.latitude,
              longitude: location.longitude,
              recorded_at: new Date().toISOString(),
              is_visible: true
            });

          if (locationError) {
            console.error('Error updating driver location:', locationError);
          } else {
            console.log('📍 Driver location updated (no active trip):', {
              latitude: location.latitude,
              longitude: location.longitude,
              timestamp: new Date().toISOString()
            });
          }
        }
      } else if (user.profile?.role === 'passenger') {
        // For passengers, store location in locations table so drivers can see them
        const { error: passengerLocationError } = await supabase
          .from('locations')
          .insert({
            user_id: user.id,
            latitude: location.latitude,
            longitude: location.longitude,
            recorded_at: new Date().toISOString(),
            is_visible: isVisible
          });

        if (passengerLocationError) {
          console.error('❌ Error updating passenger location:', passengerLocationError);
        } else {
          console.log('📍 Passenger location tracked:', {
            latitude: location.latitude,
            longitude: location.longitude,
            is_visible: isVisible,
            timestamp: new Date().toISOString()
          });
        }
      } else {
        // For admin/operator, don't share location at all
        console.log('📍 Admin/Operator location tracked (not shared):', {
          latitude: location.latitude,
          longitude: location.longitude,
          role: user.profile?.role
        });
      }
    } catch (err) {
      console.error('Failed to update location in database:', err);
    }
  };

  // Update trip-specific location for drivers
  const updateTripLocation = async (location: LocationData) => {
    if (!user?.id) return;

    try {
      // Get driver's active trip
      const { data: activeTrip, error: tripError } = await supabase
        .from('trips')
        .select('id, vehicle_id, is_shift_active')
        .eq('driver_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (tripError || !activeTrip) {
        // No active trip, skip trip location update
        return;
      }

      // Update vehicle timestamp only (location is tracked in locations table)
      const { error: vehicleError } = await supabase
        .from('vehicles')
        .update({
          updated_at: new Date().toISOString(),
        })
        .eq('id', activeTrip.vehicle_id);

      if (vehicleError) {
        console.error('Error updating vehicle timestamp:', vehicleError);
      }

      // Store trip location history (composite primary key: user_id, recorded_at)
      const { error: locationError } = await supabase
        .from('locations')
        .upsert({
          trip_id: activeTrip.id,
          vehicle_id: activeTrip.vehicle_id,
          user_id: user.id,
          latitude: location.latitude,
          longitude: location.longitude,
          recorded_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,recorded_at' // Composite primary key
        });

      if (locationError) {
        console.error('Error storing trip location history:', locationError);
      } else {
        console.log(`📍 Trip location updated for trip ${activeTrip.id}:`, {
          latitude: location.latitude,
          longitude: location.longitude
        });
      }
    } catch (err) {
      console.error('Failed to update trip location:', err);
    }
  };

  // Check if location should be updated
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

    // Update if moved more than distanceInterval meters or updateInterval seconds have passed
    const timeDiff = newLocation.timestamp.getTime() - lastLocation.timestamp.getTime();
    return distance > distanceInterval || timeDiff > updateInterval;
  };

  // Calculate distance between two coordinates (Haversine formula)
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

  // Start location tracking
  const startTracking = async () => {
    try {
      setError(null);
      
      // Request permissions first
      const hasPermissions = await requestPermissions();
      if (!hasPermissions) {
        Alert.alert(
          'Location Permission Required',
          'This app needs location access to track your position. Please enable location permissions in your device settings.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Get initial location
      const location = await Location.getCurrentPositionAsync({
        accuracy,
        maximumAge: 10000, // Accept location up to 10 seconds old
      });

      const locationData: LocationData = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || undefined,
        timestamp: new Date(location.timestamp),
      };

      setCurrentLocation(locationData);
      lastLocationRef.current = locationData;
      
      console.log('🚀 Location tracking started:', {
        role: user?.profile?.role,
        latitude: locationData.latitude,
        longitude: locationData.longitude,
        timestamp: locationData.timestamp.toISOString()
      });
      
      // Update database with initial location
      await updateLocationInDatabase(locationData);

      // Start watching location changes
      watchIdRef.current = await Location.watchPositionAsync(
        {
          accuracy,
          timeInterval: updateInterval,
          distanceInterval,
        },
        async (newLocation) => {
          const newLocationData: LocationData = {
            latitude: newLocation.coords.latitude,
            longitude: newLocation.coords.longitude,
            accuracy: newLocation.coords.accuracy || undefined,
            timestamp: new Date(newLocation.timestamp),
          };

          // Only update if location has changed significantly
          if (shouldUpdateLocation(newLocationData)) {
            setCurrentLocation(newLocationData);
            lastLocationRef.current = newLocationData;
            
            // Update database
            await updateLocationInDatabase(newLocationData);
          }
        }
      );

      setIsTracking(true);
      console.log('✅ Location tracking started');

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start location tracking';
      setError(errorMessage);
      setIsTracking(false);
      console.error('❌ Error starting location tracking:', err);
    }
  };

  // Stop location tracking
  const stopTracking = () => {
    if (watchIdRef.current) {
      watchIdRef.current.remove();
      watchIdRef.current = null;
    }
    
    setIsTracking(false);
    console.log('🛑 Location tracking stopped');
  };

  // Toggle location visibility
  const toggleVisibility = async () => {
    if (!user?.id) return;

    const newVisibility = !isVisible;
    setIsVisible(newVisibility);

    // If not tracking yet, just update the state - database will be updated when tracking starts
    if (!isTracking) {
      console.log(`👁️ Location visibility set to ${newVisibility ? 'visible' : 'hidden'} (will apply when tracking starts)`);
      return;
    }

    try {
      const isDriver = user.profile?.role === 'driver';
      
      if (isDriver) {
        // Get active trip info for driver
        const { data: activeTrip } = await supabase
          .from('trips')
          .select('id, vehicle_id')
          .eq('driver_id', user.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        // Get current location if available, otherwise use null
        let currentLatitude = null;
        let currentLongitude = null;
        
        if (lastLocationRef.current) {
          currentLatitude = lastLocationRef.current.latitude;
          currentLongitude = lastLocationRef.current.longitude;
        }

        // With normalized database, visibility is handled at UI level
        // Just log the visibility change
        console.log(`👁️ Driver location visibility ${newVisibility ? 'enabled' : 'disabled'} (UI level)`);

        // No database error since we're not updating database for visibility
      } else {
        // For passengers, update visibility in the database
        const { error: visibilityError } = await supabase
          .from('locations')
          .update({ is_visible: newVisibility })
          .eq('user_id', user.id);

        if (visibilityError) {
          console.error('❌ Error updating passenger visibility:', visibilityError);
          setIsVisible(!newVisibility); // Revert on error
        } else {
          console.log(`👁️ Passenger location visibility ${newVisibility ? 'enabled' : 'disabled'} in database`);
        }
      }
    } catch (err) {
      console.error('Failed to update visibility:', err);
      setIsVisible(!newVisibility);
    }
  };

  // Auto-start/stop based on enabled prop
  useEffect(() => {
    if (enabled && !isTracking) {
      startTracking();
    } else if (!enabled && isTracking) {
      stopTracking();
    }

    return () => {
      stopTracking();
    };
  }, [enabled]);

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
    isVisible,
    startTracking,
    stopTracking,
    toggleVisibility,
    hasPermission,
  };
}
