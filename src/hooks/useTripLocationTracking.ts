import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from './useAuth';

interface TripLocationData {
  id: string;
  trip_id: string;
  vehicle_id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  recorded_at: string;
}

interface TripLocationTrackingOptions {
  tripId?: string;
  onLocationUpdate?: (location: TripLocationData) => void;
  onError?: (error: string) => void;
  enabled?: boolean;
}

export function useTripLocationTracking({
  tripId,
  onLocationUpdate,
  onError,
  enabled = true
}: TripLocationTrackingOptions) {
  const { user } = useAuth();
  const [currentLocation, setCurrentLocation] = useState<TripLocationData | null>(null);
  const [locationHistory, setLocationHistory] = useState<TripLocationData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLatestLocation = useCallback(async () => {
    if (!tripId || !enabled) return;

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('locations')
        .select('*')
        .eq('trip_id', tripId)
        .order('recorded_at', { ascending: false })
        .limit(1)
        .single();

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          // No location data found
          return;
        }
        throw fetchError;
      }

      if (data) {
        setCurrentLocation(data);
        onLocationUpdate?.(data);
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch trip location';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [tripId, enabled, onLocationUpdate, onError]);

  const fetchLocationHistory = useCallback(async (limit: number = 50) => {
    if (!tripId || !enabled) return;

    try {
      const { data, error: fetchError } = await supabase
        .from('locations')
        .select('*')
        .eq('trip_id', tripId)
        .order('recorded_at', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;

      if (data) {
        setLocationHistory(data);
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch location history';
      setError(errorMessage);
      onError?.(errorMessage);
    }
  }, [tripId, enabled, onError]);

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

  const getEstimatedArrival = (): string | null => {
    if (!currentLocation || locationHistory.length < 2) return null;

    // Calculate average speed from recent locations
    const recentLocations = locationHistory.slice(0, 5);
    let totalDistance = 0;
    let totalTime = 0;

    for (let i = 0; i < recentLocations.length - 1; i++) {
      const current = recentLocations[i];
      const previous = recentLocations[i + 1];
      
      const distance = calculateDistance(
        previous.latitude,
        previous.longitude,
        current.latitude,
        current.longitude
      );
      
      const timeDiff = new Date(current.recorded_at).getTime() - 
                      new Date(previous.recorded_at).getTime();
      
      totalDistance += distance;
      totalTime += timeDiff;
    }

    if (totalTime === 0) return null;

    const averageSpeed = totalDistance / (totalTime / 1000); // m/s
    const averageSpeedKmh = averageSpeed * 3.6; // km/h

    // Estimate remaining time based on current speed
    // This is a simplified calculation - in reality you'd need route data
    const estimatedMinutes = Math.round(30 * (20 / averageSpeedKmh)); // Assume 20km/h average
    
    const eta = new Date(Date.now() + estimatedMinutes * 60 * 1000);
    return eta.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getCurrentSpeed = (): number | null => {
    if (locationHistory.length < 2) return null;

    const latest = locationHistory[0];
    const previous = locationHistory[1];

    const distance = calculateDistance(
      previous.latitude,
      previous.longitude,
      latest.latitude,
      latest.longitude
    );

    const timeDiff = new Date(latest.recorded_at).getTime() - 
                    new Date(previous.recorded_at).getTime();

    if (timeDiff === 0) return null;

    const speedMs = distance / (timeDiff / 1000); // m/s
    return Math.round(speedMs * 3.6); // km/h
  };

  // Set up real-time subscription
  useEffect(() => {
    if (!tripId || !enabled) return;

    // Initial fetch
    fetchLatestLocation();
    fetchLocationHistory();

    // Set up real-time subscription for location updates
    const subscription = supabase
      .channel(`trip-locations-${tripId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'locations',
          filter: `trip_id=eq.${tripId}`,
        },
        (payload) => {
          console.log('New trip location:', payload);
          const newLocation = payload.new as TripLocationData;
          setCurrentLocation(newLocation);
          setLocationHistory(prev => [newLocation, ...prev.slice(0, 49)]); // Keep last 50
          onLocationUpdate?.(newLocation);
        }
      )
      .subscribe();

    // Set up interval for periodic updates
    const interval = setInterval(fetchLatestLocation, 5000); // Update every 5 seconds

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [tripId, enabled, fetchLatestLocation, fetchLocationHistory, onLocationUpdate]);

  return {
    currentLocation,
    locationHistory,
    loading,
    error,
    fetchLatestLocation,
    fetchLocationHistory,
    getEstimatedArrival,
    getCurrentSpeed,
  };
}
