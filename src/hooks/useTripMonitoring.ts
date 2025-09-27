import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from './useAuth';

interface TripMonitoringOptions {
  tripId?: string;
  onETAUpdate?: (eta: string) => void;
  onSpeedUpdate?: (speed: number) => void;
  onPassengerCountUpdate?: (count: number) => void;
  onTripStatusUpdate?: (status: string) => void;
  onError?: (error: string) => void;
}

interface TripData {
  id: string;
  status: 'active' | 'completed' | 'cancelled';
  onboard_passengers: number;
  speed: number | null;
  eta: string | null;
  started_at: string | null;
  ended_at: string | null;
  vehicle: {
    plate_number: string;
    capacity: number;
    body_number?: string;
  };
  driver: {
    full_name: string;
    email: string;
  };
  route: {
    route_code: string;
    full_route_name: string;
    origin: string;
    destination: string;
  };
}

export function useTripMonitoring({
  tripId,
  onETAUpdate,
  onSpeedUpdate,
  onPassengerCountUpdate,
  onTripStatusUpdate,
  onError
}: TripMonitoringOptions) {
  const { user } = useAuth();
  const [tripData, setTripData] = useState<TripData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTripData = useCallback(async () => {
    if (!tripId) return;

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('trips')
        .select(`
          id,
          status,
          onboard_passengers,
          speed,
          eta,
          started_at,
          ended_at,
          vehicle:vehicles(plate_number, capacity, body_number),
          driver:users(full_name, email),
          route:routes(route_code, full_route_name, origin, destination)
        `)
        .eq('id', tripId)
        .single();

      if (fetchError) throw fetchError;

      if (data) {
        const trip: TripData = {
          id: data.id,
          status: data.status,
          onboard_passengers: data.onboard_passengers,
          speed: data.speed,
          eta: data.eta,
          started_at: data.started_at,
          ended_at: data.ended_at,
          vehicle: Array.isArray(data.vehicle) ? data.vehicle[0] : data.vehicle,
          driver: Array.isArray(data.driver) ? data.driver[0] : data.driver,
          route: Array.isArray(data.route) ? data.route[0] : data.route,
        };

        setTripData(trip);

        // Call callbacks with updated data
        if (trip.eta) onETAUpdate?.(trip.eta);
        if (trip.speed !== null) onSpeedUpdate?.(trip.speed);
        onPassengerCountUpdate?.(trip.onboard_passengers);
        onTripStatusUpdate?.(trip.status);
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch trip data';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [tripId, onETAUpdate, onSpeedUpdate, onPassengerCountUpdate, onTripStatusUpdate, onError]);

  const calculateETA = (startTime: string, currentSpeed: number, totalDistance: number): string => {
    if (!startTime || currentSpeed <= 0) return 'Calculating...';

    const start = new Date(startTime);
    const now = new Date();
    const elapsedMinutes = (now.getTime() - start.getTime()) / (1000 * 60);
    
    // Rough calculation based on speed and distance
    const remainingDistance = Math.max(0, totalDistance - (currentSpeed * elapsedMinutes / 60));
    const remainingMinutes = remainingDistance / (currentSpeed / 60);
    
    const eta = new Date(now.getTime() + remainingMinutes * 60 * 1000);
    return eta.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTripProgress = (): number => {
    if (!tripData?.started_at) return 0;

    const start = new Date(tripData.started_at);
    const now = new Date();
    const elapsed = now.getTime() - start.getTime();
    
    // Assume average trip duration of 30 minutes for progress calculation
    const averageTripDuration = 30 * 60 * 1000; // 30 minutes in milliseconds
    const progress = Math.min(100, (elapsed / averageTripDuration) * 100);
    
    return Math.round(progress);
  };

  const getCapacityStatus = (): 'available' | 'filling' | 'full' => {
    if (!tripData) return 'available';

    const capacityPercentage = (tripData.onboard_passengers / tripData.vehicle.capacity) * 100;
    
    if (capacityPercentage >= 100) return 'full';
    if (capacityPercentage >= 80) return 'filling';
    return 'available';
  };

  const getSpeedStatus = (): 'stopped' | 'slow' | 'normal' | 'fast' => {
    if (!tripData?.speed) return 'stopped';

    if (tripData.speed === 0) return 'stopped';
    if (tripData.speed < 20) return 'slow';
    if (tripData.speed > 60) return 'fast';
    return 'normal';
  };

  // Set up real-time subscription
  useEffect(() => {
    if (!tripId) return;

    // Initial fetch
    fetchTripData();

    // Set up real-time subscription
    const subscription = supabase
      .channel(`trip-${tripId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'trips',
          filter: `id=eq.${tripId}`,
        },
        (payload) => {
          console.log('Trip data updated:', payload);
          fetchTripData();
        }
      )
      .subscribe();

    // Set up interval for periodic updates
    const interval = setInterval(fetchTripData, 10000); // Update every 10 seconds

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [tripId, fetchTripData]);

  return {
    tripData,
    loading,
    error,
    fetchTripData,
    calculateETA,
    getTripProgress,
    getCapacityStatus,
    getSpeedStatus,
  };
}
