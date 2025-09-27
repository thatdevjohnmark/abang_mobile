import { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from './useAuth';

export interface PassengerLocationData {
  user_id: string;
  latitude: number;
  longitude: number;
  is_visible: boolean;
  recorded_at: string;
  user: {
    id: string;
    full_name: string;
    email: string;
    phone?: string;
  };
}

export interface UsePassengerLocationsForDriverReturn {
  passengerLocations: PassengerLocationData[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function usePassengerLocationsForDriver(): UsePassengerLocationsForDriverReturn {
  const { user } = useAuth();
  const [passengerLocations, setPassengerLocations] = useState<PassengerLocationData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPassengerLocations = async () => {
    if (user?.profile?.role !== 'driver') {
      setPassengerLocations([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log('🔍 Fetching passenger locations for driver...');

      const { data, error: fetchError } = await supabase
        .from('locations')
        .select(`
          user_id,
          latitude,
          longitude,
          is_visible,
          recorded_at,
          user:users!locations_user_id_fkey(
            id,
            full_name,
            email,
            phone
          )
        `)
        .eq('is_visible', true)
        .is('trip_id', null) // Only passenger locations (no trip_id)
        .is('vehicle_id', null) // Only passenger locations (no vehicle_id)
        .order('recorded_at', { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      // Filter out the driver's own location
      const filteredData = data?.filter(location => location.user_id !== user.id) || [];
      
      setPassengerLocations(filteredData);
      console.log(`📍 Fetched ${filteredData.length} visible passenger locations`);

    } catch (err) {
      console.error('❌ Error fetching passenger locations:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch passenger locations');
      setPassengerLocations([]);
    } finally {
      setIsLoading(false);
    }
  };

  const refresh = async () => {
    await fetchPassengerLocations();
  };

  // Fetch on mount and when user changes
  useEffect(() => {
    fetchPassengerLocations();
  }, [user?.id]);

  // Set up real-time subscription for passenger locations
  useEffect(() => {
    if (user?.profile?.role !== 'driver') return;

    console.log('📡 Setting up passenger locations subscription for driver');

    const channel = supabase
      .channel('passenger-locations-for-driver')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'locations',
          filter: 'trip_id=is.null'
        },
        (payload) => {
          console.log('📡 Passenger location change received:', payload);
          fetchPassengerLocations(); // Refresh the list
        }
      )
      .subscribe();

    return () => {
      console.log('🛑 Cleaning up passenger locations subscription');
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  return {
    passengerLocations,
    isLoading,
    error,
    refresh,
  };
}
