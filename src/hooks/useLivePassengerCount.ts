import { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { getActualPassengerCount, updateTripPassengerCount } from '../utils/passengerCount';

export interface UseLivePassengerCountOptions {
  tripId?: string;
  enabled?: boolean;
  onCountUpdate?: (count: number) => void;
}

export interface UseLivePassengerCountReturn {
  passengerCount: number;
  isLoading: boolean;
  error: string | null;
  refreshCount: () => Promise<void>;
  updateCount: () => Promise<boolean>;
}

export function useLivePassengerCount(options: UseLivePassengerCountOptions = {}): UseLivePassengerCountReturn {
  const { tripId, enabled = true, onCountUpdate } = options;
  
  const [passengerCount, setPassengerCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPassengerCount = async () => {
    if (!tripId || !enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const count = await getActualPassengerCount(tripId);
      setPassengerCount(count);
      onCountUpdate?.(count);
      console.log(`📍 Live passenger count for trip ${tripId}: ${count}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch passenger count';
      setError(errorMessage);
      console.error('❌ Error fetching passenger count:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshCount = async () => {
    await fetchPassengerCount();
  };

  const updateCount = async (): Promise<boolean> => {
    if (!tripId) return false;
    
    try {
      const success = await updateTripPassengerCount(tripId);
      if (success) {
        await fetchPassengerCount(); // Refresh the count
      }
      return success;
    } catch (err) {
      console.error('❌ Error updating passenger count:', err);
      return false;
    }
  };

  useEffect(() => {
    if (!tripId || !enabled) return;

    // Initial fetch
    fetchPassengerCount();

    // Set up real-time subscription to passenger_trips table
    const subscription = supabase
      .channel(`passenger-count-${tripId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'passenger_trips',
          filter: `trip_id=eq.${tripId}`,
        },
        (payload) => {
          console.log('🔄 Passenger trip change detected:', payload);
          // Refresh count when passenger_trips change
          fetchPassengerCount();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'trips',
          filter: `id=eq.${tripId}`,
        },
        (payload) => {
          console.log('🔄 Trip passenger count updated:', payload);
          // Update local count when trips table is updated
          const newCount = payload.new.onboard_passengers;
          setPassengerCount(newCount);
          onCountUpdate?.(newCount);
        }
      )
      .subscribe((status) => {
        console.log(`📡 Live passenger count subscription status: ${status}`);
      });

    // Cleanup subscription
    return () => {
      console.log(`🛑 Cleaning up passenger count subscription for trip ${tripId}`);
      supabase.removeChannel(subscription);
    };
  }, [tripId, enabled]);

  return {
    passengerCount,
    isLoading,
    error,
    refreshCount,
    updateCount,
  };
}
