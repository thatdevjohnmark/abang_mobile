import { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';

export interface DriverTripInfo {
  driver_id: string;
  driver_name: string;
  vehicle_body_number: string;
  vehicle_plate_number: string;
  current_speed: number;
  passenger_count: number;
  vehicle_capacity: number;
  trip_id?: string;
  route_code?: string;
  start_location?: string;
  end_location?: string;
  last_location_update?: string;
}

export interface UseDriverTripInfoOptions {
  driverId: string;
  enabled?: boolean;
}

export interface UseDriverTripInfoReturn {
  tripInfo: DriverTripInfo | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  calculateETA: (passengerLat: number, passengerLng: number) => number; // Returns ETA in minutes
}

export function useDriverTripInfo(options: UseDriverTripInfoOptions): UseDriverTripInfoReturn {
  const { driverId, enabled = true } = options;
  
  const [tripInfo, setTripInfo] = useState<DriverTripInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Calculate distance between two points using Haversine formula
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

  // Calculate ETA based on distance and current speed
  const calculateETA = (passengerLat: number, passengerLng: number): number => {
    if (!tripInfo) return 0;

    // Get driver's current location from driver_locations table
    // For now, we'll use a default calculation
    // In a real implementation, you'd get the driver's current location
    const distance = calculateDistance(
      passengerLat, 
      passengerLng, 
      passengerLat + 0.001, // Mock driver location - replace with actual
      passengerLng + 0.001
    );

    const speedKmh = tripInfo.current_speed || 30; // Default to 30 km/h if no speed data
    const speedMs = speedKmh * 1000 / 3600; // Convert to m/s
    
    if (speedMs === 0) return 0;
    
    const etaSeconds = distance / speedMs;
    return Math.ceil(etaSeconds / 60); // Return ETA in minutes
  };

  const fetchDriverTripInfo = async () => {
    if (!enabled || !driverId) return;

    console.log('🔍 Fetching driver trip info for driverId:', driverId);
    setIsLoading(true);
    setError(null);

    try {
      // Get driver's active trip with vehicle and route details
      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .select(`
          id,
          vehicle_id,
          driver_id,
          route_id,
          start_location,
          end_location,
          onboard_passengers,
          speed,
          updated_at,
          vehicle:vehicles(
            id,
            plate_number,
            body_number,
            capacity
          ),
          driver:users!trips_driver_id_fkey(
            id,
            full_name
          ),
          route:routes(
            id,
            route_code
          )
        `)
        .eq('driver_id', driverId)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (tripError) {
        // Driver might not have an active trip
        console.log('❌ No active trip found for driver:', driverId);
        console.log('Trip error:', tripError);
        setTripInfo(null);
        return;
      }

      console.log('✅ Trip data found:', tripData);

      // Get passenger count for the trip
      const { count: passengerCount } = await supabase
        .from('passenger_trips')
        .select('*', { count: 'exact', head: true })
        .eq('trip_id', tripData.id)
        .eq('status', 'onboard');

      // Get driver's last recorded location timestamp from unified locations table
      const { data: locationData } = await supabase
        .from('locations')
        .select('recorded_at')
        .eq('user_id', driverId)
        .eq('trip_id', tripData.id)
        .order('recorded_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Handle potential array shapes from relationship selects
      const vehicleRel = Array.isArray((tripData as any).vehicle) ? (tripData as any).vehicle[0] : (tripData as any).vehicle;
      const driverRel = Array.isArray((tripData as any).driver) ? (tripData as any).driver[0] : (tripData as any).driver;
      const routeRel = Array.isArray((tripData as any).route) ? (tripData as any).route[0] : (tripData as any).route;

      const driverTripInfo: DriverTripInfo = {
        driver_id: tripData.driver_id,
        driver_name: driverRel?.full_name || 'Unknown Driver',
        vehicle_body_number: vehicleRel?.body_number || 'N/A',
        vehicle_plate_number: vehicleRel?.plate_number || 'N/A',
        current_speed: tripData.speed || 0,
        passenger_count: passengerCount || 0,
        vehicle_capacity: vehicleRel?.capacity || 0,
        trip_id: tripData.id,
        route_code: routeRel?.route_code || 'N/A',
        start_location: tripData.start_location,
        end_location: tripData.end_location,
        last_location_update: (locationData as any)?.recorded_at || (tripData as any).updated_at,
      };

      setTripInfo(driverTripInfo);
      console.log('📍 Driver trip info loaded:', driverTripInfo);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch driver trip info';
      setError(errorMessage);
      console.error('❌ Error fetching driver trip info:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (enabled && driverId) {
      fetchDriverTripInfo();
    }
  }, [enabled, driverId]);

  const refresh = async () => {
    await fetchDriverTripInfo();
  };

  return {
    tripInfo,
    isLoading,
    error,
    refresh,
    calculateETA,
  };
}