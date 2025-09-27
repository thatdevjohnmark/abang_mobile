import { useState, useEffect } from 'react';
import { supabase } from '../api/supabase';

export interface SystemStats {
  totalOperators: number;
  totalDrivers: number;
  totalVehicles: number;
  activeTrips: number;
  onlineDrivers: number;
  systemHealth: 'healthy' | 'warning' | 'critical';
  responseTime: number;
  serverLoad: number;
}

export interface RecentActivity {
  id: string;
  type: 'user_created' | 'trip_started' | 'trip_completed' | 'vehicle_assigned' | 'system_alert';
  message: string;
  timestamp: string;
  user?: string;
  severity?: 'info' | 'warning' | 'error';
}

export const useSystemStats = () => {
  const [stats, setStats] = useState<SystemStats>({
    totalOperators: 0,
    totalDrivers: 0,
    totalVehicles: 0,
    activeTrips: 0,
    onlineDrivers: 0,
    systemHealth: 'healthy',
    responseTime: 0,
    serverLoad: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch user counts by role
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('role, is_visible');

      if (usersError) throw usersError;

      // Count users by role
      const totalOperators = users?.filter(u => u.role === 'operator').length || 0;
      const totalDrivers = users?.filter(u => u.role === 'driver').length || 0;
      const onlineDrivers = users?.filter(u => u.role === 'driver' && u.is_visible).length || 0;

      // Fetch vehicle count
      const { data: vehicles, error: vehiclesError } = await supabase
        .from('vehicles')
        .select('id, status');

      if (vehiclesError) throw vehiclesError;

      const totalVehicles = vehicles?.length || 0;

      // Fetch active trips
      const { data: trips, error: tripsError } = await supabase
        .from('trips')
        .select('id, status')
        .eq('status', 'active');

      if (tripsError) throw tripsError;

      const activeTrips = trips?.length || 0;

      // Simulate system health metrics (in real app, these would come from monitoring)
      const responseTime = Math.random() * 200 + 50; // 50-250ms
      const serverLoad = Math.random() * 100; // 0-100%
      
      let systemHealth: 'healthy' | 'warning' | 'critical' = 'healthy';
      if (serverLoad > 80 || responseTime > 200) {
        systemHealth = 'critical';
      } else if (serverLoad > 60 || responseTime > 150) {
        systemHealth = 'warning';
      }

      setStats({
        totalOperators,
        totalDrivers,
        totalVehicles,
        activeTrips,
        onlineDrivers,
        systemHealth,
        responseTime: Math.round(responseTime),
        serverLoad: Math.round(serverLoad),
      });

    } catch (err) {
      console.error('Error fetching system stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch system statistics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    
    // Refresh stats every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  return { stats, loading, error, refetch: fetchStats };
};

export const useRecentActivity = () => {
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActivities = async () => {
    try {
      setLoading(true);

      // Simulate recent activities (in real app, these would come from an activity log)
      const mockActivities: RecentActivity[] = [
        {
          id: '1',
          type: 'user_created',
          message: 'New operator registered: Metro Transport Co.',
          timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          user: 'admin@abang.com',
          severity: 'info',
        },
        {
          id: '2',
          type: 'trip_started',
          message: 'Trip started: Route A to Route B',
          timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
          user: 'driver@abang.com',
          severity: 'info',
        },
        {
          id: '3',
          type: 'vehicle_assigned',
          message: 'Vehicle ABC-123 assigned to driver',
          timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          user: 'operator@abang.com',
          severity: 'info',
        },
        {
          id: '4',
          type: 'system_alert',
          message: 'High server load detected',
          timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
          severity: 'warning',
        },
        {
          id: '5',
          type: 'trip_completed',
          message: 'Trip completed successfully',
          timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
          user: 'driver@abang.com',
          severity: 'info',
        },
      ];

      setActivities(mockActivities);
    } catch (error) {
      console.error('Error fetching recent activities:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
    
    // Refresh activities every 60 seconds
    const interval = setInterval(fetchActivities, 60000);
    return () => clearInterval(interval);
  }, []);

  return { activities, loading, refetch: fetchActivities };
};
