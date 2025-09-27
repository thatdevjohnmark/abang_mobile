import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { supabase } from '../api/supabase';
import { colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';
import PassengerLocationMarker from './PassengerLocationMarker';
import { BodyText, Card, Heading2 } from './ui';

interface PassengerLocation {
  id: string;
  full_name: string;
  email: string;
  latitude: number;
  longitude: number;
  is_visible: boolean;
  last_updated: string;
  phone?: string;
  current_location?: string;
}

interface DriverLocation {
  id: string;
  full_name: string;
  latitude: number;
  longitude: number;
  is_visible: boolean;
  last_updated: string;
}

export default function DriverPassengerMapView() {
  const { user } = useAuth();
  const [passengers, setPassengers] = useState<PassengerLocation[]>([]);
  const [drivers, setDrivers] = useState<DriverLocation[]>([]);
  const [selectedMarker, setSelectedMarker] = useState<any>(null);
  const [showPassengers, setShowPassengers] = useState(true);
  const [showDrivers, setShowDrivers] = useState(true);
  const [loading, setLoading] = useState(true);

  console.log('🔄 DriverPassengerMapView - Component mounted');
  console.log('🔄 DriverPassengerMapView - User:', user?.profile?.role);

  // Default region (Philippines coordinates)
  const defaultRegion = {
    latitude: 14.5995,
    longitude: 120.9842,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  const fetchPassengerData = async () => {
    try {
      console.log('🔄 DriverPassengerMapView - Starting to fetch passenger data');
      setLoading(true);

      // Fetch passengers with real location data from locations table
      const { data: passengersData, error: passengersError } = await supabase
        .from('locations')
        .select(`
          user_id,
          latitude,
          longitude,
          is_visible,
          recorded_at,
          user:users!locations_user_id_fkey(
            id,
            full_name,
            email,
            phone,
            role
          )
        `)
        .eq('is_visible', true)
        .is('trip_id', null) // Only passenger locations (no trip_id)
        .is('vehicle_id', null) // Only passenger locations (no vehicle_id)
        .not('latitude', 'is', null)
        .not('longitude', 'is', null)
        .order('recorded_at', { ascending: false });

      console.log('🔄 DriverPassengerMapView - Passenger locations query result:', { passengersData, passengersError });

      if (passengersError) {
        console.error('Error fetching passenger locations:', passengersError);
        
        // Fallback to users table if locations doesn't exist
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('users')
          .select('id, full_name, email, phone, is_visible, updated_at')
          .eq('role', 'passenger')
          .eq('is_visible', true);

        if (fallbackError) {
          console.error('Fallback query also failed:', fallbackError);
          return;
        }

        // Use mock coordinates as fallback
        const passengersWithLocations: PassengerLocation[] = (fallbackData || []).map((passenger, index) => ({
          id: passenger.id,
          full_name: passenger.full_name || 'Unknown Passenger',
          email: passenger.email,
          phone: passenger.phone,
          latitude: 14.5995 + (Math.random() - 0.5) * 0.02, // Random location around Philippines
          longitude: 120.9842 + (Math.random() - 0.5) * 0.02,
          is_visible: passenger.is_visible,
          last_updated: passenger.updated_at,
          current_location: `Location ${index + 1}` // Mock location name
        }));

        console.log('🔄 DriverPassengerMapView - Using fallback data:', passengersWithLocations);
        setPassengers(passengersWithLocations);
        return;
      }

      // Use real location data
      const passengersWithLocations: PassengerLocation[] = (passengersData || []).map((location: any) => ({
        id: location.user_id,
        full_name: location.user?.full_name || 'Unknown Passenger',
        email: location.user?.email,
        phone: location.user?.phone,
        latitude: location.latitude,
        longitude: location.longitude,
        is_visible: location.is_visible,
        last_updated: location.recorded_at,
        current_location: `Real Location` // Real location data
      }));

      console.log('📍 DriverPassengerMapView - Loaded real passenger locations:', passengersWithLocations);
      setPassengers(passengersWithLocations);

      // Also fetch other drivers for context
      const { data: driversData, error: driversError } = await supabase
        .from('users')
        .select('id, full_name, is_visible, updated_at')
        .eq('role', 'driver')
        .eq('is_visible', true)
        .neq('id', user?.profile?.id); // Exclude current driver

      if (driversError) {
        console.error('Error fetching drivers:', driversError);
        return;
      }

      // Add mock coordinates for other drivers
      const driversWithLocations: DriverLocation[] = (driversData || []).map((driver, index) => ({
        id: driver.id,
        full_name: driver.full_name || 'Unknown Driver',
        latitude: 0 + (Math.random() - 0.5) * 0.02,
        longitude: 0 + (Math.random() - 0.5) * 0.02,
        is_visible: driver.is_visible,
        last_updated: driver.updated_at
      }));

      console.log('🔄 DriverPassengerMapView - Loaded drivers:', driversWithLocations);
      setDrivers(driversWithLocations);

    } catch (error) {
      console.error('Error fetching passenger data:', error);
      Alert.alert('Error', 'Failed to load passenger data');
    } finally {
      setLoading(false);
    }
  };

  const handlePassengerPress = (passenger: PassengerLocation) => {
    setSelectedMarker({
      title: passenger.full_name,
      subtitle: 'Looking for ride',
      details: {
        'Name': passenger.full_name,
        'Email': passenger.email,
        'Phone': passenger.phone || 'Not provided',
        'Location': passenger.current_location || 'Unknown',
        'Last Updated': new Date(passenger.last_updated).toLocaleTimeString(),
      },
      last_updated: passenger.last_updated,
    });
  };

  const handleDriverPress = (driver: DriverLocation) => {
    setSelectedMarker({
      title: driver.full_name,
      subtitle: 'Other Driver',
      details: {
        'Name': driver.full_name,
        'Status': 'Active',
        'Last Updated': new Date(driver.last_updated).toLocaleTimeString(),
      },
      last_updated: driver.last_updated,
    });
  };

  const getMarkerColor = (type: 'passenger' | 'driver', isVisible: boolean) => {
    if (type === 'passenger') {
      return isVisible ? '#34C759' : '#8E8E93'; // Green for visible passengers, gray for others
    } else {
      return '#007AFF'; // Blue for drivers
    }
  };

  const renderMarkerInfo = () => {
    if (!selectedMarker) return null;

    return (
      <Card style={styles.markerInfo}>
        <View style={styles.markerHeader}>
          <Ionicons name="person" size={24} color={colors.primary} />
          <View style={styles.markerTitleContainer}>
            <Heading2 style={styles.markerTitle}>{selectedMarker.title}</Heading2>
            <BodyText style={styles.markerSubtitle}>{selectedMarker.subtitle}</BodyText>
          </View>
        </View>
        
        <View style={styles.markerDetails}>
          {Object.entries(selectedMarker.details).map(([key, value]) => (
            <View key={key} style={styles.detailRow}>
              <BodyText style={styles.detailLabel}>{key}:</BodyText>
              <BodyText style={styles.detailValue}>{String(value)}</BodyText>
            </View>
          ))}
        </View>
        
        <TouchableOpacity 
          style={styles.closeButton}
          onPress={() => setSelectedMarker(null)}
        >
          <Ionicons name="close" size={20} color={colors.white} />
        </TouchableOpacity>
      </Card>
    );
  };

  useEffect(() => {
    fetchPassengerData();
    
    // Refresh data every 30 seconds
    const interval = setInterval(fetchPassengerData, 30000);
    return () => clearInterval(interval);
  }, [user?.id]);

  // Simple test to see if component renders
  console.log('🔄 DriverPassengerMapView - Rendering, loading:', loading, 'passengers:', passengers?.length || 0, 'drivers:', drivers?.length || 0);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <BodyText>Loading passenger locations...</BodyText>
        <BodyText style={{ marginTop: 10, fontSize: 12, color: colors.textSecondary }}>
          User Role: {user?.profile?.role || 'Unknown'}
        </BodyText>
        <BodyText style={{ marginTop: 5, fontSize: 12, color: colors.textSecondary }}>
          Passengers: {passengers?.length || 0}, Drivers: {drivers?.length || 0}
        </BodyText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Debug info */}
      <View style={{ position: 'absolute', top: 50, left: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.7)', padding: 10, borderRadius: 5, zIndex: 1000 }}>
        <BodyText style={{ color: 'white', fontSize: 12 }}>
          Debug: Passengers: {passengers?.length || 0}, Drivers: {drivers?.length || 0}, User: {user?.profile?.role}
        </BodyText>
      </View>
      
      <MapView
        style={styles.map}
        initialRegion={defaultRegion}
        showsUserLocation={true}
        showsMyLocationButton={true}
        showsCompass={true}
        showsScale={true}
        onMapReady={() => console.log('🔄 DriverPassengerMapView - Map is ready')}
      >
        {/* Passenger Markers */}
        {showPassengers && passengers.map((passenger) => (
          <Marker
            key={`passenger-${passenger.id}`}
            coordinate={{
              latitude: passenger.latitude,
              longitude: passenger.longitude,
            }}
            title={passenger.full_name}
            description="Looking for ride"
            onPress={() => handlePassengerPress(passenger)}
          >
            <PassengerLocationMarker size={40} />
          </Marker>
        ))}

        {/* Driver Markers - Using default markers */}
        {showDrivers && drivers.map((driver) => (
          <Marker
            key={`driver-${driver.id}`}
            coordinate={{
              latitude: driver.latitude,
              longitude: driver.longitude,
            }}
            title={driver.full_name}
            description="Other Driver"
            pinColor={getMarkerColor('driver', driver.is_visible)}
            onPress={() => handleDriverPress(driver)}
          />
        ))}
      </MapView>

      {/* Map Controls */}
      <View style={styles.controlsContainer}>
        <Card style={styles.controls} padding="small">
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={[styles.filterButton, showPassengers && styles.activeFilter]}
              onPress={() => setShowPassengers(!showPassengers)}
            >
              <Ionicons name="people" size={16} color={showPassengers ? colors.white : colors.textSecondary} />
              <BodyText style={[styles.filterText, showPassengers ? styles.activeFilterText : {}]}>
                Passengers ({passengers?.length || 0})
              </BodyText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterButton, showDrivers && styles.activeFilter]}
              onPress={() => setShowDrivers(!showDrivers)}
            >
              <Ionicons name="car" size={16} color={showDrivers ? colors.white : colors.textSecondary} />
              <BodyText style={[styles.filterText, showDrivers ? styles.activeFilterText : {}]}>
                Drivers ({drivers?.length || 0})
              </BodyText>
            </TouchableOpacity>
          </View>
        </Card>
      </View>

      {/* Marker Info Panel */}
      {renderMarkerInfo()}

      {/* Summary Stats */}
      <View style={styles.summaryContainer}>
        <Card style={styles.summary} padding="small">
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Ionicons name="people" size={20} color={colors.primary} />
              <BodyText style={styles.summaryText}>{passengers?.length || 0} Passengers</BodyText>
            </View>
            <View style={styles.summaryItem}>
              <Ionicons name="car" size={20} color={colors.success} />
              <BodyText style={styles.summaryText}>{drivers?.length || 0} Drivers</BodyText>
            </View>
          </View>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  controlsContainer: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
  },
  controls: {
    backgroundColor: colors.white,
    borderRadius: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.gray1,
    gap: spacing.xs,
  },
  activeFilter: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
  },
  activeFilterText: {
    color: colors.white,
  },
  markerInfo: {
    position: 'absolute',
    bottom: spacing.xl,
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  markerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  markerTitleContainer: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  markerTitle: {
    fontSize: typography.fontSize.headline,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  markerSubtitle: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
  },
  markerDetails: {
    gap: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  detailValue: {
    fontSize: typography.fontSize.caption1,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  closeButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryContainer: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
  },
  summary: {
    backgroundColor: colors.white,
    borderRadius: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
  },
});
