import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { LeafletView } from 'react-native-leaflet-view';
import { supabase } from '../api/supabase';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';
import { usePassengerLocations } from '../hooks/usePassengerLocations';
import { BodyText, Card, Heading2 } from './ui';

interface VehicleLocation {
  id: string;
  plate_number: string;
  latitude: number;
  longitude: number;
  status: 'available' | 'in_use' | 'maintenance';
  driver_name?: string;
  last_updated: string;
}

interface DriverLocation {
  id: string;
  full_name: string;
  latitude: number;
  longitude: number;
  is_visible: boolean;
  last_updated: string;
  // Trip data
  active_trip?: {
    id: string;
    vehicle: {
      plate_number: string;
      capacity: number;
      body_number?: string;
    };
    route: {
      route_code: string;
      full_route_name: string;
      origin: string;
      destination: string;
    };
    onboard_passengers: number;
    status: 'active' | 'completed' | 'cancelled';
    started_at: string;
    speed?: number; // km/h
  };
}

interface PassengerLocation {
  id: string;
  full_name: string;
  latitude: number;
  longitude: number;
  is_visible: boolean;
  last_updated: string;
}

const { width, height } = Dimensions.get('window');

export default function UserMapView() {
  const { user } = useAuth();
  const userRole = user?.profile?.role || 'passenger';
  
  const [vehicles, setVehicles] = useState<VehicleLocation[]>([]);
  const [drivers, setDrivers] = useState<DriverLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showVehicles, setShowVehicles] = useState(true);
  const [showDrivers, setShowDrivers] = useState(true);
  const [showPassengers, setShowPassengers] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState<any>(null);

  // Use the passenger locations hook for drivers
  const { 
    passengers, 
    loading: passengersLoading, 
    error: passengersError,
    fetchPassengerLocations 
  } = usePassengerLocations({
    enabled: userRole === 'driver',
    refreshInterval: 30000,
    onError: (error) => console.error('Passenger locations error:', error)
  });

  // Default region (will be updated with user location)
  const defaultRegion = {
    latitude: 0,
    longitude: 0,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  };

  const fetchMapData = async () => {
    try {
      setLoading(true);

      if (userRole === 'passenger') {
        // Passengers can see available drivers and vehicles
        const { data: vehiclesData, error: vehiclesError } = await supabase
          .from('vehicles')
          .select(`
            id,
            plate_number,
            current_latitude,
            current_longitude,
            status,
            driver_id,
            updated_at,
            driver:users!vehicles_driver_id_fkey(full_name)
          `)
          .eq('status', 'available')
          .not('current_latitude', 'is', null)
          .not('current_longitude', 'is', null);

        if (vehiclesError) throw vehiclesError;

        const vehiclesWithLocations: VehicleLocation[] = (vehiclesData || []).map(vehicle => ({
          id: vehicle.id,
          plate_number: vehicle.plate_number,
          latitude: vehicle.current_latitude,
          longitude: vehicle.current_longitude,
          status: vehicle.status,
          driver_name: vehicle.driver?.full_name,
          last_updated: vehicle.updated_at,
        }));

        setVehicles(vehiclesWithLocations);
      }

      // Passenger locations are now handled by the usePassengerLocations hook
      // No need to fetch them here for drivers

      if (userRole === 'operator') {
        // Operators can see their drivers with trip data
        const { data: driversData, error: driversError } = await supabase
          .from('users')
          .select(`
            id, 
            full_name, 
            is_visible, 
            updated_at,
            driver_vehicles:vehicles!vehicles_driver_id_fkey (
              current_latitude,
              current_longitude,
              plate_number,
              capacity,
              body_number,
              status
            )
          `)
          .eq('role', 'driver')
          .eq('operator_id', user?.id)
          .eq('is_visible', true);

        if (driversError) throw driversError;

        // Get active trips for these drivers
        const driverIds = driversData?.map(d => d.id) || [];
        let activeTrips: any[] = [];
        
        console.log('🔍 Operator Map Debug:');
        console.log('Driver IDs:', driverIds);
        console.log('Drivers Data:', driversData);
        
        if ((driverIds?.length || 0) > 0) {
          const { data: tripsData, error: tripsError } = await supabase
            .from('trips')
            .select(`
              id,
              driver_id,
              onboard_passengers,
              status,
              started_at,
              speed,
              vehicle:vehicles(plate_number, capacity, body_number),
              route:routes(route_code, full_route_name, origin, destination)
            `)
            .in('driver_id', driverIds)
            .eq('status', 'active');

          console.log('Trips Query Result:', { data: tripsData, error: tripsError });
          
          if (!tripsError) {
            activeTrips = tripsData || [];
            console.log('Active Trips Found:', activeTrips);
          } else {
            console.error('Trips Query Error:', tripsError);
          }
        }

        // Transform data with real coordinates and trip info
        const driversWithLocations: DriverLocation[] = (driversData || []).map((driver) => {
          const vehicle = driver.driver_vehicles?.[0];
          const activeTrip = activeTrips.find(trip => trip.driver_id === driver.id);
          
          return {
            id: driver.id,
            full_name: driver.full_name || 'Driver',
            latitude: vehicle?.current_latitude || (defaultRegion.latitude + (Math.random() - 0.5) * 0.01),
            longitude: vehicle?.current_longitude || (defaultRegion.longitude + (Math.random() - 0.5) * 0.01),
            is_visible: driver.is_visible,
            last_updated: driver.updated_at,
            active_trip: activeTrip ? {
              id: activeTrip.id,
              vehicle: {
                plate_number: activeTrip.vehicle.plate_number,
                capacity: activeTrip.vehicle.capacity,
                body_number: activeTrip.vehicle.body_number || 'N/A',
              },
              route: {
                route_code: activeTrip.route.route_code,
                full_route_name: activeTrip.route.full_route_name,
                origin: activeTrip.route.origin,
                destination: activeTrip.route.destination,
              },
              onboard_passengers: activeTrip.onboard_passengers,
              status: activeTrip.status,
              started_at: activeTrip.started_at,
              speed: activeTrip.speed || 0,
            } : undefined,
          };
        });

        console.log('Final Drivers with Locations:', driversWithLocations);
        setDrivers(driversWithLocations);
      }

    } catch (error) {
      console.error('Error fetching map data:', error);
      Alert.alert('Error', 'Failed to load map data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMapData();
    
    // Refresh data every 30 seconds
    const interval = setInterval(fetchMapData, 30000);
    return () => clearInterval(interval);
  }, [userRole, user?.id]);

  const getVehicleMarkerColor = (status: string) => {
    switch (status) {
      case 'available': return colors.success;
      case 'in_use': return colors.warning;
      case 'maintenance': return colors.error;
      default: return colors.primary;
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const renderMarkerInfo = () => {
    if (!selectedMarker) return null;

    return (
      <Card style={styles.markerInfo} padding="medium">
        <View style={styles.markerHeader}>
          <Heading2>{selectedMarker.title}</Heading2>
          <TouchableOpacity onPress={() => setSelectedMarker(null)}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <BodyText style={styles.markerSubtitle}>{selectedMarker.subtitle}</BodyText>
        {selectedMarker.details && (
          <View style={styles.markerDetails}>
            {Object.entries(selectedMarker.details).map(([key, value]) => (
              <View key={key} style={styles.detailRow}>
                <BodyText style={styles.detailLabel}>{key}:</BodyText>
                <BodyText style={styles.detailValue}>{String(value)}</BodyText>
              </View>
            ))}
          </View>
        )}
        <BodyText style={styles.markerTime}>
          Last updated: {formatTimeAgo(selectedMarker.last_updated)}
        </BodyText>
      </Card>
    );
  };

  const getMapTitle = () => {
    switch (userRole) {
      case 'passenger': return 'Available Vehicles';
      case 'driver': return 'Passengers Nearby';
      case 'operator': return 'My Drivers';
      default: return 'Map View';
    }
  };

  // Prepare markers for Leaflet based on user role
  const leafletMarkers = [
    // Vehicle markers (for passengers)
    ...(userRole === 'passenger' && showVehicles ? vehicles.map((vehicle) => ({
      id: `vehicle-${vehicle.id}`,
      position: { lat: vehicle.latitude, lng: vehicle.longitude },
      icon: '🚗',
      size: [30, 30],
      popup: `${vehicle.plate_number}\nAvailable • ${vehicle.driver_name || 'No driver'}`,
    })) : []),
    
    // Driver markers (for operators)
    ...(userRole === 'operator' && showDrivers ? drivers.map((driver) => {
      const tripInfo = driver.active_trip 
        ? `\n🚗 ${driver.active_trip.vehicle.plate_number}\n🔢 ${driver.active_trip.vehicle.body_number || 'N/A'}\n⚡ ${driver.active_trip.speed || 0} km/h`
        : '\n⏸️ No active trip';
      
      return {
        id: `driver-${driver.id}`,
        position: { lat: driver.latitude, lng: driver.longitude },
        icon: driver.active_trip ? '🚌' : '👤',
        size: [30, 30],
        popup: `${driver.full_name}${tripInfo}`,
      };
    }) : []),
    
    // Passenger markers (for drivers)
    ...(userRole === 'driver' && showPassengers ? passengers.map((passenger) => ({
      id: `passenger-${passenger.id}`,
      position: { lat: passenger.latitude, lng: passenger.longitude },
      icon: '🚶',
      size: [30, 30],
      popup: `${passenger.full_name}\nLooking for ride`,
    })) : [])
  ];

  return (
    <View style={styles.container}>
      <LeafletView
        style={styles.map}
        mapCenterPosition={{ lat: defaultRegion.latitude, lng: defaultRegion.longitude }}
        zoom={13}
        mapMarkers={leafletMarkers}
        onMapReady={() => console.log('Leaflet map is ready')}
        onMarkerPress={(marker) => {
          // Handle marker press based on user role
          if (userRole === 'passenger' && marker.id.startsWith('vehicle-')) {
            const vehicleId = marker.id.replace('vehicle-', '');
            const vehicle = vehicles.find(v => v.id === vehicleId);
            if (vehicle) {
              setSelectedMarker({
                title: vehicle.plate_number,
                subtitle: `Available • ${vehicle.driver_name || 'No driver'}`,
                details: {
                  'Status': 'Available',
                  'Driver': vehicle.driver_name || 'Unassigned',
                },
                last_updated: vehicle.last_updated,
              });
            }
          } else if (userRole === 'operator' && marker.id.startsWith('driver-')) {
            const driverId = marker.id.replace('driver-', '');
            const driver = drivers.find(d => d.id === driverId);
            if (driver) {
              const details: any = {
                'Driver': driver.full_name,
              };

              if (driver.active_trip) {
                details['Plate Number'] = driver.active_trip.vehicle.plate_number;
                details['Body Number'] = driver.active_trip.vehicle.body_number || 'N/A';
                details['Speed'] = `${driver.active_trip.speed || 0} km/h`;
              }

              setSelectedMarker({
                title: driver.full_name,
                subtitle: driver.active_trip 
                  ? `${driver.active_trip.vehicle.plate_number} • ${driver.active_trip.vehicle.body_number || 'N/A'} • ${driver.active_trip.speed || 0} km/h` 
                  : 'Available Driver',
                details,
                last_updated: driver.last_updated,
              });
            }
          } else if (userRole === 'driver' && marker.id.startsWith('passenger-')) {
            const passengerId = marker.id.replace('passenger-', '');
            const passenger = passengers.find(p => p.id === passengerId);
            if (passenger) {
              setSelectedMarker({
                title: passenger.full_name,
                subtitle: 'Looking for ride',
                details: {
                  'Status': 'Available',
                },
                last_updated: passenger.last_updated,
              });
            }
          }
        }}
      />

      {/* Map Controls */}
      <View style={styles.controlsContainer}>
        <Card style={styles.controls} padding="small">
          <View style={styles.filterRow}>
            {userRole === 'passenger' && (
              <TouchableOpacity
                style={[styles.filterButton, showVehicles && styles.activeFilter]}
                onPress={() => setShowVehicles(!showVehicles)}
              >
                <Ionicons name="car" size={16} color={showVehicles ? colors.white : colors.textSecondary} />
                <BodyText style={[styles.filterText, showVehicles && styles.activeFilterText]}>
                  Vehicles ({vehicles?.length || 0})
                </BodyText>
              </TouchableOpacity>
            )}

            {userRole === 'operator' && (
              <TouchableOpacity
                style={[styles.filterButton, showDrivers && styles.activeFilter]}
                onPress={() => setShowDrivers(!showDrivers)}
              >
                <Ionicons name="person" size={16} color={showDrivers ? colors.white : colors.textSecondary} />
                <BodyText style={[styles.filterText, showDrivers && styles.activeFilterText]}>
                  Drivers ({drivers?.length || 0})
                </BodyText>
              </TouchableOpacity>
            )}

            {userRole === 'driver' && (
              <TouchableOpacity
                style={[styles.filterButton, showPassengers && styles.activeFilter]}
                onPress={() => setShowPassengers(!showPassengers)}
              >
                <Ionicons name="people" size={16} color={showPassengers ? colors.white : colors.textSecondary} />
                <BodyText style={[styles.filterText, showPassengers && styles.activeFilterText]}>
                  Passengers ({passengers?.length || 0})
                </BodyText>
              </TouchableOpacity>
            )}
          </View>
        </Card>
      </View>

      {/* Trip Summary for Operators */}
      {userRole === 'operator' && (
        <View style={styles.summaryContainer}>
          <Card style={styles.summary} padding="small">
            <Heading2 style={styles.summaryTitle}>Driver Status</Heading2>
            <View style={styles.summaryStats}>
              <View style={styles.statItem}>
                <BodyText style={styles.statNumber}>{drivers?.filter(d => d.active_trip)?.length || 0}</BodyText>
                <BodyText style={styles.statLabel}>On Trip</BodyText>
              </View>
              <View style={styles.statItem}>
                <BodyText style={styles.statNumber}>{drivers?.filter(d => !d.active_trip)?.length || 0}</BodyText>
                <BodyText style={styles.statLabel}>Available</BodyText>
              </View>
              <View style={styles.statItem}>
                <BodyText style={styles.statNumber}>
                  {drivers.reduce((total, driver) => total + (driver.active_trip?.onboard_passengers || 0), 0)}
                </BodyText>
                <BodyText style={styles.statLabel}>Total Passengers</BodyText>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.debugButton} 
              onPress={() => {
                console.log('🔍 Manual Debug - Current Drivers:', drivers);
                console.log('🔍 Manual Debug - Current Passengers:', passengers);
                fetchMapData();
                fetchPassengerLocations();
              }}
            >
              <BodyText style={styles.debugButtonText}>Debug Data</BodyText>
            </TouchableOpacity>
          </Card>
        </View>
      )}

      {/* Marker Info Panel */}
      {renderMarkerInfo()}

      {/* Refresh Button */}
      <TouchableOpacity style={styles.refreshButton} onPress={fetchMapData}>
        <Ionicons name="refresh" size={24} color={colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: width,
    height: height,
  },
  controlsContainer: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.md,
    right: spacing.md,
  },
  controls: {
    backgroundColor: colors.white,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.gray300,
    backgroundColor: colors.white,
  },
  activeFilter: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    marginLeft: spacing.xs,
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },
  activeFilterText: {
    color: colors.white,
  },
  markerContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  markerInfo: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    maxHeight: 200,
  },
  markerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  markerSubtitle: {
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  markerDetails: {
    marginBottom: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  detailLabel: {
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
  },
  detailValue: {
    color: colors.textSecondary,
  },
  markerTime: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  refreshButton: {
    position: 'absolute',
    bottom: spacing.lg,
    right: spacing.md,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  summaryContainer: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
  },
  summary: {
    backgroundColor: colors.white,
  },
  summaryTitle: {
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },
  statLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  debugButton: {
    marginTop: spacing.sm,
    padding: spacing.xs,
    backgroundColor: colors.gray200,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  debugButtonText: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },
});
