import { useCallback, useEffect, useState } from 'react';
import { subscribeToVehicleUpdates, supabase } from '../api/supabase';
import { Vehicle } from '../types';

export const useLiveTracking = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVehicles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) {
        setError(error.message);
        return;
      }

      setVehicles(data || []);
    } catch (err) {
      setError('Failed to fetch vehicles');
      console.error('Error fetching vehicles:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial fetch
    fetchVehicles();

    // Subscribe to real-time updates
    const subscription = subscribeToVehicleUpdates((payload) => {
      console.log('Real-time update received:', payload);
      
      if (payload.eventType === 'INSERT') {
        setVehicles(prev => [payload.new, ...prev]);
      } else if (payload.eventType === 'UPDATE') {
        setVehicles(prev => 
          prev.map(vehicle => 
            vehicle.id === payload.new.id ? payload.new : vehicle
          )
        );
      } else if (payload.eventType === 'DELETE') {
        setVehicles(prev => 
          prev.filter(vehicle => vehicle.id !== payload.old.id)
        );
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchVehicles]);

  const updateVehicleLocation = useCallback(async (
    vehicleId: string,
    latitude: number,
    longitude: number
  ) => {
    try {
      const { error } = await supabase
        .from('vehicles')
        .update({
          latitude,
          longitude,
          updated_at: new Date().toISOString(),
        })
        .eq('id', vehicleId);

      if (error) {
        setError(error.message);
        return false;
      }

      return true;
    } catch (err) {
      setError('Failed to update vehicle location');
      console.error('Error updating vehicle location:', err);
      return false;
    }
  }, []);

  const getVehicleById = useCallback((vehicleId: string) => {
    return vehicles.find(vehicle => vehicle.id === vehicleId);
  }, [vehicles]);

  const getActiveVehicles = useCallback(() => {
    return vehicles.filter(vehicle => vehicle.status === 'active');
  }, [vehicles]);

  const getVehiclesByType = useCallback((type: Vehicle['type']) => {
    return vehicles.filter(vehicle => vehicle.type === type);
  }, [vehicles]);

  return {
    vehicles,
    loading,
    error,
    fetchVehicles,
    updateVehicleLocation,
    getVehicleById,
    getActiveVehicles,
    getVehiclesByType,
  };
};
