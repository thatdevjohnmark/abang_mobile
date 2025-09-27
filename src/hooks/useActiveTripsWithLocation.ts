import { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from './useAuth';

export interface TripWithLocation {
  id: string;
  status: string;
  onboard_passengers: number;
  speed: number | null;
  started_at: string | null;
  start_location: string;
  end_location: string;
  // Driver info
  driver: {
    id: string;
    full_name: string;
    email: string;
  };
  // Vehicle info
  vehicle: {
    id: string;
    plate_number: string;
    body_number: string | null;
    capacity: number;
  } | null;
  // Route info
  route: {
    id: string;
    route_code: string;
    origin: string;
    destination: string;
    full_route_name: string;
  } | null;
  // Current location from driver_locations
  current_location: {
    latitude: number;
    longitude: number;
    updated_at: string;
    is_visible: boolean;
  } | null;
}

export interface UseActiveTripsWithLocationOptions {
  enabled?: boolean;
}

export interface UseActiveTripsWithLocationReturn {
  activeTrips: TripWithLocation[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useActiveTripsWithLocation(options: UseActiveTripsWithLocationOptions = {}): UseActiveTripsWithLocationReturn {
  const { enabled = true } = options;
  const { user } = useAuth();
  
  const [trips, setTrips] = useState<TripWithLocation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch active trips with their current location
  const fetchActiveTrips = async () => {
    if (!enabled) return;

    console.log('🚌 useActiveTripsWithLocation: Fetching active trips with location');
    setIsLoading(true);
    setError(null);

    try {
      // Build query based on user role
      let query = supabase
        .from('trips')
        .select(`
          id,
          status,
          onboard_passengers,
          speed,
          started_at,
          start_location,
          end_location,
          driver:users!trips_driver_id_fkey(
            id,
            full_name,
            email,
            operator_id
          ),
          vehicle:vehicles!trips_vehicle_id_fkey(
            id,
            plate_number,
            body_number,
            capacity,
            operator_id
          ),
          route:routes(
            id,
            route_code,
            origin,
            destination,
            full_route_name
          )
        `)
        .eq('status', 'active');

      // Apply role-based filtering
      if (user?.profile?.role === 'operator') {
        // Operators can only see trips from their own vehicles/drivers
        query = query.eq('vehicle.operator_id', user.id);
      }
      // Admins can see all trips (no additional filter needed)

      const { data: trips, error: tripsError } = await query;

      if (tripsError) {
        throw tripsError;
      }

      // Then, get the latest location for each trip
      const tripsWithLocations = await Promise.all(
        (trips || []).map(async (trip) => {
          try {
            const { data: latestLocation, error: locationError } = await supabase
              .from('locations')
              .select('latitude, longitude, recorded_at')
              .eq('trip_id', trip.id)
              .order('recorded_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            return {
              ...trip,
              current_location: latestLocation || null
            };
          } catch (err) {
            // If no location data exists for this trip, return trip without location
            console.log(`No location data found for trip ${trip.id}`);
            return {
              ...trip,
              current_location: null
            };
          }
        })
      );

      const data = tripsWithLocations;
      const fetchError = null;

      console.log('📊 Active trips query result:', data?.length || 0, 'trips');
      console.log('📋 Raw trips data:', data);
      console.log('❌ Error:', fetchError);
      
      // Debug vehicle data specifically
      if (data && data.length > 0) {
        data.forEach((trip, index) => {
          console.log(`🚗 Trip ${index + 1} vehicle data:`, {
            trip_id: trip.id,
            vehicle_id: trip.vehicle_id,
            vehicle: trip.vehicle,
            has_vehicle: !!trip.vehicle
          });
        });
      }
      console.log('👤 User role:', user?.profile?.role);
      console.log('🔍 User ID:', user?.id);

      if (fetchError) {
        console.error('❌ Fetch error:', fetchError);
        throw fetchError;
      }

      // Transform the data to match our interface
      const transformedTrips: TripWithLocation[] = (data || []).map((trip: any) => ({
        id: trip.id,
        status: trip.status,
        onboard_passengers: trip.onboard_passengers,
        speed: trip.speed,
        started_at: trip.started_at,
        start_location: trip.start_location,
        end_location: trip.end_location,
        driver: {
          id: trip.driver.id,
          full_name: trip.driver.full_name,
          email: trip.driver.email,
        },
        vehicle: trip.vehicle ? {
          id: trip.vehicle.id,
          plate_number: trip.vehicle.plate_number,
          body_number: trip.vehicle.body_number,
          capacity: trip.vehicle.capacity,
        } : null,
        route: trip.route ? {
          id: trip.route.id,
          route_code: trip.route.route_code,
          origin: trip.route.origin,
          destination: trip.route.destination,
          full_route_name: trip.route.full_route_name,
        } : null,
        current_location: trip.current_location ? {
          latitude: trip.current_location.latitude,
          longitude: trip.current_location.longitude,
          updated_at: trip.current_location.recorded_at,
          is_visible: true, // All locations in the locations table are considered visible
        } : null,
      }));

      // Filter out trips without valid location data
      const tripsWithLocation = transformedTrips.filter(trip => 
        trip.current_location && 
        trip.current_location.latitude && 
        trip.current_location.longitude
      );

      setTrips(tripsWithLocation);
      console.log(`🚌 Fetched ${tripsWithLocation.length} active trips with location data`);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch active trips';
      setError(errorMessage);
      console.error('❌ Error fetching active trips:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Set up realtime subscription for trips and driver locations
  useEffect(() => {
    if (!enabled || !user?.id) return;

    console.log('🔄 Setting up realtime subscription for active trips');

    // Fetch initial data
    fetchActiveTrips();

    // Set up realtime subscription for trips
    const tripsChannel = supabase
      .channel('active-trips-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trips',
          filter: 'status=eq.active',
        },
        (payload) => {
          console.log('🔄 Trip update:', payload);
          // Refresh trips when trip status changes
          fetchActiveTrips();
        }
      )
      .subscribe();

    // Set up realtime subscription for locations
    const locationsChannel = supabase
      .channel('locations-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'locations',
        },
        (payload) => {
          console.log('🔄 Location update:', payload);
          // Refresh trips when location changes
          fetchActiveTrips();
        }
      )
      .subscribe();

    // Cleanup subscriptions
    return () => {
      console.log('🛑 Cleaning up active trips subscriptions');
      supabase.removeChannel(tripsChannel);
      supabase.removeChannel(locationsChannel);
    };
  }, [enabled, user?.id]);

  // Refresh function
  const refresh = async () => {
    await fetchActiveTrips();
  };

  return {
    activeTrips: trips,
    isLoading,
    error,
    refresh,
  };
}
