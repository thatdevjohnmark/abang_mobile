import { useState } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../api/supabase';
import { updateTripPassengerCount } from '../utils/passengerCount';
import { useAuth } from './useAuth';

interface TripManagementOptions {
  onTripJoined?: (tripId: string) => void;
  onTripLeft?: (tripId: string) => void;
  onError?: (error: string) => void;
}

export function useTripManagement({
  onTripJoined,
  onTripLeft,
  onError
}: TripManagementOptions = {}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const joinTrip = async (tripId: string, pickupLocation?: string, dropoffLocation?: string) => {
    if (!user) {
      const error = 'User not authenticated';
      onError?.(error);
      Alert.alert('Error', error);
      return false;
    }

    try {
      setLoading(true);

      // Check if user is already on a trip
      const { data: existingTrip, error: existingError } = await supabase
        .from('passenger_trips')
        .select('id, trip_id, status')
        .eq('passenger_id', user.id)
        .in('status', ['boarding', 'onboard'])
        .single();

      if (existingError && existingError.code !== 'PGRST116') {
        throw existingError;
      }

      if (existingTrip) {
        const error = 'You are already on a trip. Please complete your current trip first.';
        onError?.(error);
        Alert.alert('Already on Trip', error);
        return false;
      }

      // Check trip capacity
      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .select(`
          id,
          onboard_passengers,
          vehicle:vehicles(capacity),
          status
        `)
        .eq('id', tripId)
        .single();

      if (tripError) throw tripError;

      if (tripData.status !== 'active') {
        const error = 'This trip is no longer active';
        onError?.(error);
        Alert.alert('Trip Unavailable', error);
        return false;
      }

      const vehicle = Array.isArray(tripData.vehicle) ? tripData.vehicle[0] : tripData.vehicle;
      if (tripData.onboard_passengers >= vehicle.capacity) {
        const error = 'This trip is full';
        onError?.(error);
        Alert.alert('Trip Full', error);
        return false;
      }

      // Join the trip
      const { data: passengerTrip, error: joinError } = await supabase
        .from('passenger_trips')
        .insert({
          trip_id: tripId,
          passenger_id: user.id,
          pickup_location: pickupLocation,
          dropoff_location: dropoffLocation,
          status: 'boarding',
          fare_amount: 0, // TODO: Calculate fare based on route
        })
        .select()
        .single();

      if (joinError) throw joinError;

      // Update trip passenger count with actual count
      const countUpdated = await updateTripPassengerCount(tripId);
      if (!countUpdated) {
        console.error('Failed to update trip passenger count');
        // Don't throw here as the passenger was already added
      }

      onTripJoined?.(tripId);
      Alert.alert('Success', 'You have successfully joined the trip!');
      return true;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to join trip';
      onError?.(errorMessage);
      Alert.alert('Error', errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const leaveTrip = async (tripId: string) => {
    if (!user) {
      const error = 'User not authenticated';
      onError?.(error);
      Alert.alert('Error', error);
      return false;
    }

    try {
      setLoading(true);

      // Find the passenger trip record
      const { data: passengerTrip, error: findError } = await supabase
        .from('passenger_trips')
        .select('id, status')
        .eq('trip_id', tripId)
        .eq('passenger_id', user.id)
        .single();

      if (findError) {
        if (findError.code === 'PGRST116') {
          const error = 'You are not on this trip';
          onError?.(error);
          Alert.alert('Not on Trip', error);
          return false;
        }
        throw findError;
      }

      // Update passenger trip status
      const { error: updateError } = await supabase
        .from('passenger_trips')
        .update({
          status: 'cancelled',
          alighted_at: new Date().toISOString(),
        })
        .eq('id', passengerTrip.id);

      if (updateError) throw updateError;

      // Update trip passenger count with actual count
      const countUpdated = await updateTripPassengerCount(tripId);
      if (!countUpdated) {
        console.error('Failed to update trip passenger count');
      }

      onTripLeft?.(tripId);
      Alert.alert('Success', 'You have left the trip');
      return true;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to leave trip';
      onError?.(errorMessage);
      Alert.alert('Error', errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const getUserTrips = async () => {
    if (!user) return [];

    try {
      const { data: trips, error } = await supabase
        .from('passenger_trips')
        .select(`
          id,
          trip_id,
          status,
          boarded_at,
          alighted_at,
          pickup_location,
          dropoff_location,
          fare_amount,
          created_at,
          trip:trips(
            id,
            start_location,
            end_location,
            status,
            started_at,
            ended_at,
            vehicle:vehicles(plate_number, capacity),
            driver:users(full_name, email),
            route:routes(route_code, full_route_name, origin, destination)
          )
        `)
        .eq('passenger_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return trips || [];

    } catch (error) {
      console.error('Error fetching user trips:', error);
      onError?.(error instanceof Error ? error.message : 'Failed to fetch trips');
      return [];
    }
  };

  const getCurrentTrip = async () => {
    if (!user) return null;

    try {
      const { data: currentTrip, error } = await supabase
        .from('passenger_trips')
        .select(`
          id,
          trip_id,
          status,
          boarded_at,
          pickup_location,
          dropoff_location,
          fare_amount,
          trip:trips(
            id,
            start_location,
            end_location,
            status,
            started_at,
            onboard_passengers,
            speed,
            vehicle:vehicles(plate_number, capacity, body_number),
            driver:users(full_name, email),
            route:routes(route_code, full_route_name, origin, destination)
          )
        `)
        .eq('passenger_id', user.id)
        .in('status', ['boarding', 'onboard'])
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // No current trip
        }
        throw error;
      }

      return currentTrip;

    } catch (error) {
      console.error('Error fetching current trip:', error);
      onError?.(error instanceof Error ? error.message : 'Failed to fetch current trip');
      return null;
    }
  };

  return {
    loading,
    joinTrip,
    leaveTrip,
    getUserTrips,
    getCurrentTrip,
  };
}
