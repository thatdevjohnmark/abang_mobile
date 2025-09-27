import { useEffect, useRef, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from './useAuth';

export interface RealtimeLocationData {
  user_id?: string; // For driver_locations
  passenger_id?: string; // For passenger_locations
  latitude: number;
  longitude: number;
  is_visible: boolean;
  updated_at: string;
  trip_id?: string; // For driver_locations
  vehicle_id?: string; // For driver_locations
  // Additional user info if available
  user?: {
    full_name?: string;
    email?: string;
    role?: string;
  };
}

export interface UseRealtimeLocationsOptions {
  enabled?: boolean;
  includeUserInfo?: boolean;
}

export interface UseRealtimeLocationsReturn {
  locations: RealtimeLocationData[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useRealtimeLocations(options: UseRealtimeLocationsOptions = {}): UseRealtimeLocationsReturn {
  const { enabled = true, includeUserInfo = true } = options;
  const { user } = useAuth();
  
  const [locations, setLocations] = useState<RealtimeLocationData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const maxRetries = 3;

  // Determine which table to subscribe to based on user role
  const getTargetTable = () => {
    // Note: After database normalization, we now use the 'locations' table
    // and 'useActiveTripsWithLocation' hook instead of separate driver/passenger location tables
    // This hook is kept for backward compatibility but should be replaced with useActiveTripsWithLocation
    
    // For now, return null to disable this hook since it references old tables
    return null;
  };

  // Test connection and table existence
  const testConnection = async () => {
    const targetTable = getTargetTable();
    if (!targetTable) return false;

    try {
      // Test basic connection by querying the table
      const { data, error } = await supabase
        .from(targetTable)
        .select('*')
        .limit(1);

      if (error) {
        console.error(`❌ Table ${targetTable} connection test failed:`, error);
        return false;
      }

      console.log(`✅ Table ${targetTable} connection test passed`);
      return true;
    } catch (err) {
      console.error(`❌ Connection test failed for ${targetTable}:`, err);
      return false;
    }
  };

  // Fetch initial locations
  const fetchLocations = async () => {
    const targetTable = getTargetTable();
    if (!targetTable || !enabled) return;

    console.log('🔍 useRealtimeLocations: Fetching locations');
    console.log('👤 User role:', user?.profile?.role);
    console.log('📊 Target table:', targetTable);
    console.log('✅ Enabled:', enabled);

    setIsLoading(true);
    setError(null);

    try {
      // Test connection first
      const connectionOk = await testConnection();
      if (!connectionOk) {
        throw new Error(`Cannot connect to ${targetTable} table`);
      }
      let query = supabase
        .from(targetTable)
        .select(targetTable === 'passenger_locations' ? 'passenger_id, latitude, longitude, is_visible, updated_at' : 'user_id, latitude, longitude, is_visible, updated_at, trip_id, vehicle_id')
        .eq('is_visible', true); // Only get visible locations

      // Apply role-based filtering for driver_locations
      if (targetTable === 'driver_locations') {
        if (user?.profile?.role === 'operator') {
          // Operators can only see drivers that belong to them
          query = query.eq('operator_id', user.profile.id);
        }
        // Passengers and Admins can see all visible drivers (no additional filter)
      }

      // Include user info if requested
      if (includeUserInfo) {
        if (targetTable === 'passenger_locations') {
          query = query.select(`
            passenger_id,
            latitude,
            longitude,
            is_visible,
            updated_at,
            user:users!passenger_locations_passenger_id_fkey(full_name, email, role)
          `);
        } else {
          // For driver_locations, include trip information for passenger filtering
          if (user?.profile?.role === 'passenger') {
            query = query.select(`
              user_id,
              latitude,
              longitude,
              is_visible,
              updated_at,
              trip_id,
              vehicle_id,
              user:users!driver_locations_user_id_fkey(
                full_name, 
                email, 
                role
              ),
              trip:trips!driver_locations_trip_id_fkey(
                id,
                status,
                start_location,
                end_location,
                started_at,
                speed,
                onboard_passengers,
                route:routes(
                  id,
                  route_code,
                  origin,
                  destination,
                  full_route_name
                ),
                vehicle:vehicles(
                  id,
                  plate_number,
                  capacity,
                  body_number
                )
              )
            `);
          } else {
            query = query.select(`
              user_id,
              latitude,
              longitude,
              is_visible,
              updated_at,
              user:users!driver_locations_user_id_fkey(full_name, email, role)
            `);
          }
        }
      }

      const { data, error: fetchError } = await query;

      console.log('📊 Query result for', targetTable, ':', data?.length || 0, 'records');
      console.log('📋 Raw data:', data);
      console.log('❌ Error:', fetchError);

      if (fetchError) {
        console.error('❌ Fetch error:', fetchError);
        throw fetchError;
      }

      // Apply post-fetch filtering for passengers (only show drivers with active trips)
      let filteredData = data || [];
      if (targetTable === 'driver_locations' && user?.profile?.role === 'passenger') {
        filteredData = (data || []).filter((location: any) => {
          // Check if the driver has an active trip
          const user = location.user;
          if (!user || !user.trips) return false;
          
          // Filter for active trips
          const activeTrips = user.trips.filter((trip: any) => trip.status === 'active');
          return activeTrips.length > 0;
        });
      }

      setLocations(filteredData);
      console.log(`📍 Fetched ${filteredData?.length || 0} ${targetTable} locations (filtered for ${user?.profile?.role})`);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch locations';
      setError(errorMessage);
      console.error('❌ Error fetching locations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Set up realtime subscription
  useEffect(() => {
    const targetTable = getTargetTable();
    if (!targetTable || !enabled || !user?.id) return;

    console.log(`🔄 Setting up realtime subscription for ${targetTable}`);

    // Fetch initial data
    fetchLocations();

    // Set up realtime subscription
    const channel = supabase
      .channel(`${targetTable}-changes`)
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all changes (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: targetTable,
        },
        (payload) => {
          console.log(`🔄 Realtime update for ${targetTable}:`, payload);

          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const newLocation = payload.new as RealtimeLocationData;
            
            // Only include visible locations
            if (newLocation.is_visible) {
              // Apply role-based filtering for real-time updates
              let shouldInclude = true;
              
              if (targetTable === 'driver_locations') {
                if (user?.profile?.role === 'operator') {
                  // Operators can only see drivers that belong to them
                  shouldInclude = newLocation.user?.operator_id === user.profile.id;
                } else if (user?.profile?.role === 'passenger') {
                  // Passengers can only see drivers with active trips
                  // Note: This is a simplified check - in production, you might want to fetch trip data
                  shouldInclude = true; // We'll let the periodic refresh handle the filtering
                }
                // Admins can see all drivers
              }
              
              if (shouldInclude) {
                setLocations(prev => {
                  const id = newLocation.user_id || newLocation.passenger_id;
                  const existingIndex = prev.findIndex(loc => 
                    (loc.user_id || loc.passenger_id) === id
                  );
                  
                  if (existingIndex >= 0) {
                    // Update existing location
                    const updated = [...prev];
                    updated[existingIndex] = newLocation;
                    return updated;
                  } else {
                    // Add new location
                    return [...prev, newLocation];
                  }
                });
              }
            }
          } else if (payload.eventType === 'DELETE') {
            const deletedLocation = payload.old as RealtimeLocationData;
            const id = deletedLocation.user_id || deletedLocation.passenger_id;
            
            setLocations(prev => 
              prev.filter(loc => (loc.user_id || loc.passenger_id) !== id)
            );
          }
        }
      )
      .subscribe((status, err) => {
        console.log(`📡 Realtime subscription status for ${targetTable}:`, status);
        
        if (status === 'SUBSCRIBED') {
          console.log(`✅ Successfully subscribed to ${targetTable} changes`);
          setError(null); // Clear any previous errors
          retryCountRef.current = 0; // Reset retry count on successful subscription
        } else if (status === 'CHANNEL_ERROR') {
          const errorMsg = `Failed to subscribe to ${targetTable} changes${err ? `: ${err.message}` : ''}`;
          console.error('❌ Subscription error:', errorMsg, err);
          setError(errorMsg);
          
          // Retry subscription if we haven't exceeded max retries
          if (retryCountRef.current < maxRetries) {
            retryCountRef.current += 1;
            console.log(`🔄 Retrying subscription (attempt ${retryCountRef.current}/${maxRetries})...`);
            setTimeout(() => {
              // Re-setup the subscription by calling fetchLocations
              fetchLocations();
            }, 2000 * retryCountRef.current); // Exponential backoff
          }
        } else if (status === 'TIMED_OUT') {
          const errorMsg = `Subscription to ${targetTable} timed out`;
          console.error('❌ Subscription timeout:', errorMsg);
          setError(errorMsg);
          
          // Retry subscription if we haven't exceeded max retries
          if (retryCountRef.current < maxRetries) {
            retryCountRef.current += 1;
            console.log(`🔄 Retrying subscription after timeout (attempt ${retryCountRef.current}/${maxRetries})...`);
            setTimeout(() => {
              // Re-setup the subscription by calling fetchLocations
              fetchLocations();
            }, 3000 * retryCountRef.current); // Longer delay for timeout
          }
        } else if (status === 'CLOSED') {
          console.log(`🔒 Subscription to ${targetTable} closed`);
        }
      });

    // Cleanup subscription
    return () => {
      console.log(`🛑 Cleaning up realtime subscription for ${targetTable}`);
      supabase.removeChannel(channel);
    };
  }, [enabled, user?.id, user?.profile?.role, includeUserInfo]);

  // Refresh function
  const refresh = async () => {
    await fetchLocations();
  };

  return {
    locations,
    isLoading,
    error,
    refresh,
  };
}
