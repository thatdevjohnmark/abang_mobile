import { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { Trip, User, Vehicle } from '../types';

export interface TripWithDetails extends Trip {
  vehicle?: Vehicle;
  driver?: User;
  passenger_count?: number;
}

export const useActiveTrips = () => {
  const [activeTrips, setActiveTrips] = useState<TripWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActiveTrips = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch active trips with vehicle and driver details
      const { data: trips, error: tripsError } = await supabase
        .from('trips')
        .select(`
          *,
          vehicle:vehicles(*),
          driver:users!trips_driver_id_fkey(*)
        `)
        .eq('status', 'active');

      if (tripsError) {
        console.error('Error fetching trips:', tripsError);
        setError('Failed to fetch trips');
        return;
      }

      // Get passenger count for each trip
      const tripsWithPassengerCount = await Promise.all(
        (trips || []).map(async (trip) => {
          const { count } = await supabase
            .from('passenger_trips')
            .select('*', { count: 'exact', head: true })
            .eq('trip_id', trip.id)
            .eq('status', 'active');

          return {
            ...trip,
            passenger_count: count || 0,
          };
        })
      );

      setActiveTrips(tripsWithPassengerCount);
    } catch (error) {
      console.error('Error fetching active trips:', error);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const joinTrip = async (tripId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Please log in to join a trip' };
      }

      // Find the trip to check capacity
      const trip = activeTrips.find(t => t.id === tripId);
      if (!trip) {
        return { success: false, error: 'Trip not found' };
      }

      // Check if trip has available capacity
      if (trip.passenger_count >= (trip.vehicle?.capacity || 0)) {
        return { success: false, error: 'This trip is already at full capacity' };
      }

      // Check if user is already in this trip
      const { data: existingPassenger } = await supabase
        .from('passenger_trips')
        .select('*')
        .eq('trip_id', tripId)
        .eq('passenger_id', user.id)
        .eq('status', 'active')
        .single();

      if (existingPassenger) {
        return { success: false, error: 'You are already in this trip' };
      }

      // Add passenger to trip
      const { error } = await supabase
        .from('passenger_trips')
        .insert({
          trip_id: tripId,
          passenger_id: user.id,
          status: 'active',
          joined_at: new Date().toISOString(),
        });

      if (error) {
        console.error('Error joining trip:', error);
        return { success: false, error: 'Failed to join trip. Please try again.' };
      }

      // Refresh trips data
      await fetchActiveTrips();
      return { success: true };
    } catch (error) {
      console.error('Error joining trip:', error);
      return { success: false, error: 'An unexpected error occurred' };
    }
  };

  const leaveTrip = async (tripId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Please log in to leave a trip' };
      }

      // Remove passenger from trip
      const { error } = await supabase
        .from('passenger_trips')
        .update({ 
          status: 'cancelled',
          left_at: new Date().toISOString()
        })
        .eq('trip_id', tripId)
        .eq('passenger_id', user.id)
        .eq('status', 'active');

      if (error) {
        console.error('Error leaving trip:', error);
        return { success: false, error: 'Failed to leave trip. Please try again.' };
      }

      // Refresh trips data
      await fetchActiveTrips();
      return { success: true };
    } catch (error) {
      console.error('Error leaving trip:', error);
      return { success: false, error: 'An unexpected error occurred' };
    }
  };

  const getUserTrips = async (): Promise<TripWithDetails[]> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      // Get trips where user is a passenger
      const { data: passengerTrips, error } = await supabase
        .from('passenger_trips')
        .select(`
          trip_id,
          status,
          joined_at,
          trip:trips(
            *,
            vehicle:vehicles(*),
            driver:users!trips_driver_id_fkey(*)
          )
        `)
        .eq('passenger_id', user.id)
        .eq('status', 'active');

      if (error) {
        console.error('Error fetching user trips:', error);
        return [];
      }

      return (passengerTrips || []).map(pt => ({
        ...pt.trip,
        passenger_count: 0, // Will be calculated separately if needed
      }));
    } catch (error) {
      console.error('Error fetching user trips:', error);
      return [];
    }
  };

  // Set up real-time subscription
  useEffect(() => {
    fetchActiveTrips();

    // Subscribe to trip changes
    const tripSubscription = supabase
      .channel('active-trips')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'trips' },
        () => {
          fetchActiveTrips();
        }
      )
      .subscribe();

    // Subscribe to passenger trip changes
    const passengerTripSubscription = supabase
      .channel('passenger-trips')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'passenger_trips' },
        () => {
          fetchActiveTrips();
        }
      )
      .subscribe();

    return () => {
      tripSubscription.unsubscribe();
      passengerTripSubscription.unsubscribe();
    };
  }, []);

  return {
    activeTrips,
    loading,
    error,
    fetchActiveTrips,
    joinTrip,
    leaveTrip,
    getUserTrips,
  };
};
