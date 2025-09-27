import { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';

export interface UseRealtimePassengerCountOptions {
  tripId?: string;
  enabled?: boolean;
  onCountUpdate?: (count: number) => void;
}

export interface UseRealtimePassengerCountReturn {
  passengerCount: number;
  isLoading: boolean;
  error: string | null;
  incrementCount: () => Promise<boolean>;
  decrementCount: () => Promise<boolean>;
  setCount: (count: number) => Promise<boolean>;
  refreshCount: () => Promise<void>;
}

export function useRealtimePassengerCount(options: UseRealtimePassengerCountOptions = {}): UseRealtimePassengerCountReturn {
  const { tripId, enabled = true, onCountUpdate } = options;
  
  const [passengerCount, setPassengerCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPassengerCount = async () => {
    if (!tripId || !enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('trips')
        .select('onboard_passengers')
        .eq('id', tripId)
        .single();

      if (fetchError) {
        throw fetchError;
      }

      const count = data?.onboard_passengers || 0;
      setPassengerCount(count);
      onCountUpdate?.(count);
      console.log(`📍 Fetched passenger count for trip ${tripId}: ${count}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch passenger count';
      setError(errorMessage);
      console.error('❌ Error fetching passenger count:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const updatePassengerCount = async (newCount: number): Promise<boolean> => {
    if (!tripId) return false;
    
    try {
      const { error: updateError } = await supabase
        .from('trips')
        .update({ 
          onboard_passengers: newCount,
          updated_at: new Date().toISOString()
        })
        .eq('id', tripId);

      if (updateError) {
        console.error('❌ Error updating passenger count:', updateError);
        return false;
      }

      console.log(`✅ Updated passenger count for trip ${tripId} to ${newCount}`);
      return true;
    } catch (err) {
      console.error('❌ Error in updatePassengerCount:', err);
      return false;
    }
  };

  const incrementCount = async (): Promise<boolean> => {
    const newCount = passengerCount + 1;
    return await updatePassengerCount(newCount);
  };

  const decrementCount = async (): Promise<boolean> => {
    const newCount = Math.max(0, passengerCount - 1);
    return await updatePassengerCount(newCount);
  };

  const setCount = async (count: number): Promise<boolean> => {
    const newCount = Math.max(0, count);
    return await updatePassengerCount(newCount);
  };

  const refreshCount = async () => {
    await fetchPassengerCount();
  };

  useEffect(() => {
    if (!tripId || !enabled) {
      console.log('🚫 useRealtimePassengerCount: Skipping setup - no tripId or disabled');
      return;
    }

    console.log(`🚀 Setting up real-time passenger count for trip: ${tripId}`);

    // Initial fetch
    fetchPassengerCount();

    // Set up real-time subscription to trips table for passenger count changes
    const subscription = supabase
      .channel(`realtime-passenger-count-${tripId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'trips',
          filter: `id=eq.${tripId}`,
        },
        (payload) => {
          console.log('🔄 Real-time passenger count update received:', payload);
          const newCount = payload.new.onboard_passengers;
          console.log(`📊 Updating passenger count from ${passengerCount} to ${newCount}`);
          setPassengerCount(newCount);
          onCountUpdate?.(newCount);
        }
      )
      .subscribe((status) => {
        console.log(`📡 Real-time passenger count subscription status: ${status}`);
        if (status === 'SUBSCRIBED') {
          console.log(`✅ Successfully subscribed to passenger count updates for trip ${tripId}`);
        } else if (status === 'CHANNEL_ERROR') {
          console.error(`❌ Failed to subscribe to passenger count updates for trip ${tripId}`);
          setError('Failed to subscribe to real-time updates');
        } else if (status === 'TIMED_OUT') {
          console.error(`⏰ Subscription timed out for trip ${tripId}`);
          setError('Real-time subscription timed out');
        }
      });

    // Cleanup subscription
    return () => {
      console.log(`🛑 Cleaning up real-time passenger count subscription for trip ${tripId}`);
      supabase.removeChannel(subscription);
    };
  }, [tripId, enabled, passengerCount]);

  return {
    passengerCount,
    isLoading,
    error,
    incrementCount,
    decrementCount,
    setCount,
    refreshCount,
  };
}
