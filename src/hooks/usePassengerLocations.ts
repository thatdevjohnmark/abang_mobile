import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../api/supabase';

export interface PassengerLocation {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  latitude: number;
  longitude: number;
  is_visible: boolean;
  last_updated: string;
  current_location?: string;
}

interface UsePassengerLocationsOptions {
  enabled?: boolean;
  refreshInterval?: number; // in milliseconds
  onError?: (error: string) => void;
}

export function usePassengerLocations({
  enabled = true,
  refreshInterval = 30000, // 30 seconds
  onError
}: UsePassengerLocationsOptions = {}) {
  const [passengers, setPassengers] = useState<PassengerLocation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPassengerLocations = useCallback(async () => {
    if (!enabled) return;

    // Note: passenger_locations table no longer exists after database normalization
    // This hook is kept for backward compatibility but should be replaced
    console.log('⚠️ usePassengerLocations: passenger_locations table no longer exists');
    setLoading(false);
    setError('passenger_locations table no longer exists after database normalization');
    return;

  }, [enabled, onError]);

  // Set up real-time subscription
  useEffect(() => {
    if (!enabled) return;

    // Initial fetch
    fetchPassengerLocations();

    // Set up real-time subscription for passenger location updates
    const subscription = supabase
      .channel('passenger-locations')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'passenger_locations',
        },
        (payload) => {
          console.log('Passenger location updated:', payload);
          fetchPassengerLocations();
        }
      )
      .subscribe();

    // Set up interval for periodic updates
    const interval = setInterval(fetchPassengerLocations, refreshInterval);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [enabled, fetchPassengerLocations, refreshInterval]);

  return {
    passengers,
    loading,
    error,
    fetchPassengerLocations,
  };
}
