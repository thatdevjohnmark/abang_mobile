import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../api/supabase';
import DriverStatusIndicator from '../components/DriverStatusIndicator';
import { BodyText, Button, Card, Heading1, Heading2 } from '../components/ui';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { useActiveTripsWithLocation } from '../hooks/useActiveTripsWithLocation';
import { useAuth } from '../hooks/useAuth';
import { useLiveLocation } from '../hooks/useLiveLocation';

interface ActiveTrip {
  id: string;
  vehicle_id: string;
  driver_id: string;
  route_id: string;
  start_location: string;
  end_location: string;
  started_at: string;
  onboard_passengers: number;
  status: 'active' | 'completed' | 'cancelled';
  vehicle: {
    plate_number: string;
    capacity: number;
  };
  route: {
    route_code: string;
    full_route_name: string;
    origin: string;
    destination: string;
  };
}

interface AvailableVehicle {
  id: string;
  plate_number: string;
  capacity: number;
  body_number?: string;
}

interface AvailableRoute {
  id: string;
  route_code: string;
  full_route_name: string;
  origin: string;
  destination: string;
  distance_km: number;
  estimated_duration_minutes: number;
}

export default function DriverDashboard() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(null);
  
  // Get real-time trip data (same as MapScreen)
  const { activeTrips } = useActiveTripsWithLocation();
  const realtimeActiveTrip = activeTrips?.find(trip => trip.driver.id === user?.profile?.id) || null;
  const [availableVehicles, setAvailableVehicles] = useState<AvailableVehicle[]>([]);
  const [availableRoutes, setAvailableRoutes] = useState<AvailableRoute[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showVehicleSelector, setShowVehicleSelector] = useState(false);
  const [showRouteSelector, setShowRouteSelector] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<AvailableVehicle | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<AvailableRoute | null>(null);
  const [locationPermissionGranted, setLocationPermissionGranted] = useState(false);

  // Location tracking hooks
  const {
    currentLocation,
    isTracking,
    error: locationError,
    isVisible,
    startTracking,
    stopTracking,
    toggleVisibility,
    hasPermission
  } = useLiveLocation({
    enabled: true, // ✅ Auto-start location tracking for drivers
    updateInterval: 5000,
    distanceInterval: 5,
    isVisible: true
  });

  // Note: Passenger locations are no longer tracked separately in the normalized database
  // Passengers are tracked through passenger_trips table instead



  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const statusPulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    checkActiveTrip();
    requestLocationPermission();
    debugDriverInfo();
    
    // Start entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Start status pulse animation
    const startStatusPulse = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(statusPulseAnim, {
            toValue: 1.1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(statusPulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    startStatusPulse();
    
    // Refresh available vehicles every 30 seconds to ensure up-to-date list
    const vehicleRefreshInterval = setInterval(() => {
      if (showVehicleSelector) {
        loadAvailableVehicles();
      }
    }, 30000);

    return () => clearInterval(vehicleRefreshInterval);
  }, [showVehicleSelector, fadeAnim, slideAnim, scaleAnim, statusPulseAnim]);

  const getTimeOfDay = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Morning';
    if (hour < 17) return 'Afternoon';
    return 'Evening';
  };

  const debugDriverInfo = () => {
    if (user?.profile) {
      console.log('Driver Profile Info:', {
        id: user.profile.id,
        email: user.profile.email,
        role: user.profile.role,
        operator_id: user.profile.operator_id,
        full_name: user.profile.full_name
      });
    } else {
      console.log('No user profile found');
    }
  };

  const loadAllVehiclesDebug = async () => {
    if (!user?.profile?.operator_id) {
      Alert.alert('Error', 'No operator assigned to driver');
      return;
    }

    try {
      // Test 1: Query ALL vehicles (no filters) to check RLS
      console.log('🧪 Test 1: Querying ALL vehicles (no filters)');
      const { data: allVehiclesNoFilter, error: allVehiclesNoFilterError } = await supabase
        .from('vehicles')
        .select('id, plate_number, operator_id, status, is_visible, driver_id');
      
      console.log('🧪 All vehicles (no filter):', { data: allVehiclesNoFilter, error: allVehiclesNoFilterError });

      // Test 2: Query vehicles for specific operator
      console.log('🧪 Test 2: Querying vehicles for operator:', user.profile.operator_id);
      const { data, error } = await supabase
        .from('vehicles')
        .select('id, plate_number, capacity, body_number, status, is_visible, driver_id, operator_id, created_at, updated_at')
        .eq('operator_id', user.profile.operator_id);

      console.log('🧪 Vehicles for operator:', { data, error });

      if (error) {
        console.error('Error loading all vehicles:', error);
        Alert.alert('Error', `Failed to load vehicles: ${error.message}`);
        return;
      }

      console.log('🔍 ALL VEHICLES FOR OPERATOR:', data);
      
      if (data && data.length > 0) {
        const vehicleDetails = data.map(vehicle => ({
          plate: vehicle.plate_number,
          status: vehicle.status,
          isVisible: vehicle.is_visible,
          hasDriver: vehicle.driver_id !== null,
          driverId: vehicle.driver_id,
          capacity: vehicle.capacity
        }));
        
        console.log('📋 Vehicle Summary:', vehicleDetails);
        
        Alert.alert(
          'All Vehicles Debug',
          `Found ${data.length} vehicles for your operator.\n\nCheck console for detailed information.`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Debug', 'No vehicles found for your operator');
      }
    } catch (error) {
      console.error('Error in debug function:', error);
      Alert.alert('Error', 'Failed to load debug information');
    }
  };

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermissionGranted(status === 'granted');
      
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Required',
          'This app needs location access to track your position and manage trips.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
    }
  };

  const checkActiveTrip = async () => {
    if (!user?.profile?.id) return;
    
    setLoading(true);
    try {
      console.log('🔍 Checking for active trip for driver:', user.profile.id);
      
      // First, let's check what trips exist for this driver
      const { data: allTrips, error: allTripsError } = await supabase
        .from('trips')
        .select('id, status, is_shift_active, driver_id, created_at')
        .eq('driver_id', user.profile.id)
        .order('created_at', { ascending: false });

      if (allTripsError) {
        console.error('Error fetching all trips:', allTripsError);
      } else {
        console.log('📋 All trips for driver:', allTrips);
      }

      // Now check for active trips with more flexible conditions
      const { data, error } = await supabase
        .from('trips')
        .select(`
          *,
          vehicle:vehicles(plate_number, capacity),
          route:routes(route_code, full_route_name, origin, destination)
        `)
        .eq('driver_id', user.profile.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error checking active trip:', error);
        Alert.alert('Error', 'Failed to check active trip status');
        return;
      }

      console.log('🎯 Active trip found:', data);
      
      // If we found an active trip, use it regardless of is_shift_active
      if (data && data.length > 0) {
        const tripData = data[0];
        // Preserve the current passenger count if it exists and is more recent
        setActiveTrip(prev => {
          if (prev && prev.id === tripData.id && prev.onboard_passengers !== undefined) {
            return { ...tripData, onboard_passengers: prev.onboard_passengers };
          }
          return tripData;
        });
      } else {
        setActiveTrip(null);
      }
    } catch (error) {
      console.error('Error checking active trip:', error);
      Alert.alert('Error', 'Failed to check active trip status');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableVehicles = async () => {
    if (!user?.profile?.id) {
      console.error('No user profile ID found');
      return;
    }

    if (!user.profile.operator_id) {
      console.error('Driver has no operator assigned');
      Alert.alert('Error', 'You are not assigned to any operator. Please contact your administrator.');
      return;
    }
    
    try {
      console.log('🔍 Loading vehicles for operator:', user.profile.operator_id);
      
      // First, let's see ALL vehicles for this operator (without filters)
      console.log('🔍 Querying vehicles with operator_id:', user.profile.operator_id);
      
      const { data: allVehicles, error: allVehiclesError } = await supabase
        .from('vehicles')
        .select('id, plate_number, capacity, body_number, status, is_visible, driver_id, operator_id')
        .eq('operator_id', user.profile.operator_id);

      console.log('🔍 Supabase query result:', { data: allVehicles, error: allVehiclesError });

      if (allVehiclesError) {
        console.error('Error loading all vehicles:', allVehiclesError);
        Alert.alert('Error', `Failed to load vehicles: ${allVehiclesError.message}`);
        return;
      }

      console.log('📊 All vehicles for operator:', allVehicles?.length || 0);
      console.log('📋 Vehicle details:', allVehicles);

      // Now apply the filters - only get vehicles that are truly available
      const { data, error } = await supabase
        .from('vehicles')
        .select(`
          id, 
          plate_number, 
          capacity, 
          body_number, 
          status, 
          is_visible, 
          driver_id,
          operator_id
        `)
        .eq('operator_id', user.profile.operator_id)
        .is('driver_id', null) // No driver currently assigned
        .eq('status', 'available') // Vehicle is available
        .eq('is_visible', true); // Vehicle is visible to drivers

      if (error) {
        console.error('Error loading filtered vehicles:', error);
        Alert.alert('Error', `Failed to load available vehicles: ${error.message}`);
        return;
      }

      console.log('✅ Available vehicles found:', data?.length || 0);
      console.log('🚗 Available vehicle details:', data);
      
      // Debug: Show why vehicles might be filtered out
      if (allVehicles && allVehicles.length > 0) {
        const filteredOut = allVehicles.filter(vehicle => {
          const hasDriver = vehicle.driver_id !== null;
          const notAvailable = vehicle.status !== 'available';
          const notVisible = !vehicle.is_visible;
          return hasDriver || notAvailable || notVisible;
        });
        
        if (filteredOut.length > 0) {
          console.log('❌ Vehicles filtered out:', filteredOut);
          filteredOut.forEach(vehicle => {
            console.log(`🚫 ${vehicle.plate_number}:`, {
              hasDriver: vehicle.driver_id !== null,
              status: vehicle.status,
              isVisible: vehicle.is_visible
            });
          });
        }
      }
      
      setAvailableVehicles(data || []);
      
      if (!data || data.length === 0) {
        const message = allVehicles && allVehicles.length > 0 
          ? 'All vehicles for your operator are either assigned to other drivers, not available, or not visible.'
          : 'There are no vehicles assigned to your operator.';
        
        Alert.alert(
          'No Vehicles Available', 
          message
        );
      }
    } catch (error) {
      console.error('Error loading vehicles:', error);
      Alert.alert('Error', 'Failed to load available vehicles');
    }
  };

  const loadAvailableRoutes = async () => {
    if (!user?.profile?.id) {
      console.error('No user profile ID found');
      return;
    }
    
    try {
      console.log('Loading ALL routes for driver');
      
      const { data, error } = await supabase
        .from('routes')
        .select('id, route_code, full_route_name, origin, destination, distance_km, estimated_duration_minutes, is_active, operator_id')
        .eq('is_active', true);

      if (error) {
        console.error('Error loading routes:', error);
        Alert.alert('Error', `Failed to load available routes: ${error.message}`);
        return;
      }

      console.log('Available routes found:', data?.length || 0);
      console.log('Routes data:', data);
      setAvailableRoutes(data || []);
      
      if (!data || data.length === 0) {
        Alert.alert(
          'No Routes Available', 
          'There are no active routes in the system. Please contact your administrator.'
        );
      }
    } catch (error) {
      console.error('Error loading routes:', error);
      Alert.alert('Error', 'Failed to load available routes');
    }
  };

  const startShift = async () => {
    if (!locationPermissionGranted) {
      Alert.alert(
        'Location Permission Required',
        'Please enable location access to start your shift.',
        [{ text: 'OK' }]
      );
      return;
    }

    if (!selectedVehicle) {
      Alert.alert('Vehicle Required', 'Please select a vehicle first.');
      setShowVehicleSelector(true);
      return;
    }

    if (!selectedRoute) {
      Alert.alert('Route Required', 'Please select a route first.');
      setShowRouteSelector(true);
      return;
    }

    setLoading(true);
    try {
      // Double-check vehicle is still available before starting shift
      const { data: vehicleCheck, error: vehicleCheckError } = await supabase
        .from('vehicles')
        .select('id, driver_id, status, plate_number')
        .eq('id', selectedVehicle.id)
        .single();

      if (vehicleCheckError) {
        Alert.alert('Error', 'Failed to verify vehicle availability');
        setLoading(false);
        return;
      }

      if (vehicleCheck.driver_id !== null) {
        Alert.alert(
          'Vehicle Unavailable', 
          `Vehicle ${vehicleCheck.plate_number} is currently in use by another driver. Please select a different vehicle.`,
          [{ text: 'OK', onPress: () => {
            setSelectedVehicle(null);
            setShowVehicleSelector(true);
            loadAvailableVehicles();
          }}]
        );
        setLoading(false);
        return;
      }

      if (vehicleCheck.status !== 'available') {
        Alert.alert(
          'Vehicle Unavailable', 
          `Vehicle ${vehicleCheck.plate_number} is no longer available. Please select a different vehicle.`,
          [{ text: 'OK', onPress: () => {
            setSelectedVehicle(null);
            setShowVehicleSelector(true);
            loadAvailableVehicles();
          }}]
        );
        setLoading(false);
        return;
      }

      // Get current location
      const location = await Location.getCurrentPositionAsync({});
      const startLocation = `${location.coords.latitude},${location.coords.longitude}`;

      // Create new trip
      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .insert({
          vehicle_id: selectedVehicle.id,
          driver_id: user?.profile?.id,
          route_id: selectedRoute.id,
          start_location: startLocation,
          end_location: selectedRoute.destination,
          started_at: new Date().toISOString(),
          onboard_passengers: 0,
          status: 'active',
          is_shift_active: true,
        })
        .select(`
          *,
          vehicle:vehicles(plate_number, capacity),
          route:routes(route_code, full_route_name, origin, destination)
        `)
        .single();

      if (tripError) {
        console.error('Error creating trip:', tripError);
        Alert.alert('Error', 'Failed to start shift');
        return;
      }

      // Update vehicle status to in_use and assign driver
      const { error: vehicleError } = await supabase
        .from('vehicles')
        .update({
          status: 'in_use',
          driver_id: user?.profile?.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedVehicle.id);

      if (vehicleError) {
        console.error('Error updating vehicle:', vehicleError);
        Alert.alert('Error', 'Failed to update vehicle status');
        return;
      }

      // Update driver status to visible
      const { error: driverError } = await supabase
        .from('users')
        .update({ is_visible: true })
        .eq('id', user?.profile?.id);

      if (driverError) {
        console.error('Error updating driver status:', driverError);
      }

      setActiveTrip(tripData);
      setShowVehicleSelector(false);
      setShowRouteSelector(false);
      
      Alert.alert(
        'Shift Started!',
        `You're now driving ${selectedVehicle.plate_number} on route ${selectedRoute.route_code}. Opening map...`,
        [
          { 
            text: 'OK', 
            onPress: () => {
              // Navigate to Map tab
              navigation.navigate('Map' as never);
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error starting shift:', error);
      Alert.alert('Error', 'Failed to start shift');
    } finally {
      setLoading(false);
    }
  };

  const endShift = async () => {
    if (!realtimeActiveTrip) return;

    Alert.alert(
      'End Shift',
      'Are you sure you want to end your shift? This will release your vehicle and complete the trip.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Shift',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              // Get current location
              const location = await Location.getCurrentPositionAsync({});
              const endLocation = `${location.coords.latitude},${location.coords.longitude}`;

              // Update trip status
              const { error: tripError } = await supabase
                .from('trips')
                .update({
                  status: 'completed',
                  ended_at: new Date().toISOString(),
                  is_shift_active: false,
                })
                .eq('id', realtimeActiveTrip.id);

              if (tripError) {
                console.error('Error updating trip:', tripError);
                Alert.alert('Error', 'Failed to end shift');
                return;
              }

              // Release vehicle
              const { error: vehicleError } = await supabase
                .from('vehicles')
                .update({
                  status: 'available',
                  driver_id: null,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', realtimeActiveTrip.vehicle?.id);

              if (vehicleError) {
                console.error('Error updating vehicle:', vehicleError);
                Alert.alert('Error', 'Failed to release vehicle');
                return;
              }

              // Update driver status
              const { error: driverError } = await supabase
                .from('users')
                .update({ is_visible: false })
                .eq('id', user?.profile?.id);

              if (driverError) {
                console.error('Error updating driver status:', driverError);
              }

              setActiveTrip(null);
              setSelectedVehicle(null);
              setSelectedRoute(null);
              
              Alert.alert('Shift Ended', 'Your shift has been completed successfully.');
            } catch (error) {
              console.error('Error ending shift:', error);
              Alert.alert('Error', 'Failed to end shift');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await checkActiveTrip();
    setRefreshing(false);
  };

  const renderMainActionCard = () => {
    if (realtimeActiveTrip) {
      return (
        <Card style={styles.mainActionCard} padding="large">
          <View style={styles.mainActionHeader}>
            <View style={styles.mainActionIcon}>
              <Ionicons name="car" size={32} color={colors.success} />
            </View>
            <View style={styles.mainActionContent}>
              <Heading2 style={styles.mainActionTitle}>Trip Active</Heading2>
              <BodyText style={styles.mainActionSubtitle}>
                {realtimeActiveTrip.vehicle?.plate_number || 'N/A'} • {realtimeActiveTrip.route?.route_code || 'N/A'}
              </BodyText>
            </View>
            <Button
              title="End Trip"
              onPress={endShift}
              variant="secondary"
              size="small"
              style={styles.endTripButton}
            />
          </View>
        </Card>
      );
    }

    return (
      <Card style={styles.mainActionCard} padding="large">
        <View style={styles.mainActionHeader}>
          <View style={styles.mainActionIcon}>
            <Ionicons name="play-circle" size={32} color={colors.primary} />
          </View>
          <View style={styles.mainActionContent}>
            <Heading2 style={styles.mainActionTitle}>Start Your Shift</Heading2>
            <BodyText style={styles.mainActionSubtitle}>
              {selectedVehicle && selectedRoute 
                ? `Ready to start with ${selectedVehicle.plate_number}`
                : 'Select vehicle and route to begin'
              }
            </BodyText>
          </View>
          <Button
            title={loading ? "Starting..." : "Start"}
            onPress={startShift}
            variant="primary"
            size="small"
            style={styles.startButton}
            disabled={!selectedVehicle || !selectedRoute || loading}
          />
        </View>
      </Card>
    );
  };

  const renderTripInfo = () => {
    if (!realtimeActiveTrip) return null;

    return (
      <Card style={styles.tripInfoCard} padding="large">
        <View style={styles.tripInfoHeader}>
          <Heading2 style={styles.tripInfoTitle}>Trip Details</Heading2>
        </View>
        
        <View style={styles.tripInfoGrid}>
          <View style={styles.tripInfoItem}>
            <View style={styles.tripInfoIcon}>
              <Ionicons name="car" size={20} color={colors.primary} />
            </View>
            <View style={styles.tripInfoContent}>
              <BodyText style={styles.tripInfoLabel}>Vehicle</BodyText>
              <BodyText style={styles.tripInfoValue}>{realtimeActiveTrip.vehicle?.plate_number || 'N/A'}</BodyText>
            </View>
          </View>
          
          <View style={styles.tripInfoItem}>
            <View style={styles.tripInfoIcon}>
              <Ionicons name="map" size={20} color={colors.primary} />
            </View>
            <View style={styles.tripInfoContent}>
              <BodyText style={styles.tripInfoLabel}>Route</BodyText>
              <BodyText style={styles.tripInfoValue}>{realtimeActiveTrip.route?.route_code || 'N/A'}</BodyText>
            </View>
          </View>
          
        </View>
      </Card>
    );
  };

  const renderQuickStats = () => {
    if (!realtimeActiveTrip) return null;

    return (
      <View style={styles.quickStatsContainer}>
        <View style={styles.quickStatItem}>
          <View style={styles.quickStatIcon}>
            <Ionicons name="location" size={20} color={isTracking ? colors.success : colors.gray400} />
          </View>
          <BodyText style={styles.quickStatLabel}>Location</BodyText>
          <BodyText style={styles.quickStatValue}>
            {isTracking ? 'Sharing' : 'Stopped'}
          </BodyText>
        </View>
        
        <View style={styles.quickStatItem}>
          <View style={styles.quickStatIcon}>
            <Ionicons name="eye" size={20} color={isVisible ? colors.primary : colors.gray400} />
          </View>
          <BodyText style={styles.quickStatLabel}>Visibility</BodyText>
          <BodyText style={styles.quickStatValue}>
            {isVisible ? 'Visible' : 'Hidden'}
          </BodyText>
        </View>
        
      </View>
    );
  };


  const renderVehicleSelector = () => {
    if (!showVehicleSelector) return null;

    return (
      <Card style={styles.selectorCard} padding="large">
        <View style={styles.selectorHeader}>
          <View style={styles.selectorTitleContainer}>
            <Heading2 style={styles.selectorTitle}>Select Vehicle</Heading2>
            <BodyText style={styles.selectorSubtitle}>Choose your vehicle to start the shift</BodyText>
          </View>
          <Button
            title="Close"
            onPress={() => setShowVehicleSelector(false)}
            variant="secondary"
            size="small"
            style={styles.closeButton}
          />
        </View>
        
        <ScrollView 
          style={styles.selectorList} 
          showsVerticalScrollIndicator={true}
          nestedScrollEnabled={true}
          scrollEnabled={true}
        >
          {availableVehicles.length > 0 ? (
            availableVehicles.map((vehicle) => (
              <View key={vehicle.id} style={styles.selectorItemContainer}>
                <View style={styles.vehicleInfo}>
                  <View style={styles.vehicleIconContainer}>
                    <Ionicons name="car" size={20} color={colors.primary} />
                  </View>
                  <View style={styles.vehicleDetails}>
                    <BodyText style={styles.vehiclePlate}>{vehicle.plate_number}</BodyText>
                    <BodyText style={styles.vehicleCapacity}>{vehicle.capacity} seats</BodyText>
                    {vehicle.body_number && (
                      <BodyText style={styles.vehicleBody}>Body: {vehicle.body_number}</BodyText>
                    )}
                  </View>
                </View>
                <Button
                  title={selectedVehicle?.id === vehicle.id ? "Selected" : "Select"}
                  onPress={async () => {
                    // Double-check vehicle is still available before selection
                    const { data: vehicleCheck, error: checkError } = await supabase
                      .from('vehicles')
                      .select('id, driver_id, status')
                      .eq('id', vehicle.id)
                      .single();

                    if (checkError) {
                      Alert.alert('Error', 'Failed to verify vehicle availability');
                      return;
                    }

                    if (vehicleCheck.driver_id !== null) {
                      Alert.alert(
                        'Vehicle Unavailable', 
                        'This vehicle is currently in use by another driver. Please select a different vehicle.',
                        [{ text: 'OK', onPress: () => loadAvailableVehicles() }]
                      );
                      return;
                    }

                    if (vehicleCheck.status !== 'available') {
                      Alert.alert(
                        'Vehicle Unavailable', 
                        'This vehicle is no longer available. Please select a different vehicle.',
                        [{ text: 'OK', onPress: () => loadAvailableVehicles() }]
                      );
                      return;
                    }

                    setSelectedVehicle(vehicle);
                    setShowVehicleSelector(false);
                    loadAvailableRoutes();
                  }}
                  variant={selectedVehicle?.id === vehicle.id ? 'primary' : 'secondary'}
                  size="small"
                  style={styles.selectButton}
                />
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyStateIcon}>
                <Ionicons name="car-outline" size={48} color={colors.gray400} />
              </View>
              <BodyText style={styles.emptyStateText}>
                No vehicles available
              </BodyText>
              <BodyText style={styles.emptyStateSubtext}>
                Please contact your operator or administrator
              </BodyText>
            </View>
          )}
        </ScrollView>
        
        <View style={styles.selectorActions}>
          <Button
            title="Refresh"
            onPress={loadAvailableVehicles}
            variant="secondary"
            style={styles.actionButton}
          />
        </View>
      </Card>
    );
  };

  const renderRouteSelector = () => {
    if (!showRouteSelector) return null;

    return (
      <Card style={styles.selectorCard} padding="large">
        <View style={styles.selectorHeader}>
          <View style={styles.selectorTitleContainer}>
            <Heading2 style={styles.selectorTitle}>Select Route</Heading2>
            <BodyText style={styles.selectorSubtitle}>Choose your route to start the shift</BodyText>
          </View>
          <Button
            title="Close"
            onPress={() => setShowRouteSelector(false)}
            variant="secondary"
            size="small"
            style={styles.closeButton}
          />
        </View>
        
        <ScrollView 
          style={styles.selectorList} 
          showsVerticalScrollIndicator={true}
          nestedScrollEnabled={true}
          scrollEnabled={true}
        >
          {availableRoutes.length > 0 ? (
            availableRoutes.map((route) => (
              <View key={route.id} style={styles.selectorItemContainer}>
                <View style={styles.routeInfo}>
                  <View style={styles.routeIconContainer}>
                    <Ionicons name="map" size={20} color={colors.primary} />
                  </View>
                  <View style={styles.routeDetails}>
                    <BodyText style={styles.routeCode}>{route.route_code}</BodyText>
                    <BodyText style={styles.routeName}>{route.full_route_name}</BodyText>
                    <BodyText style={styles.routeDistance}>
                      {route.distance_km} km • {route.estimated_duration_minutes} min
                    </BodyText>
                  </View>
                </View>
                <Button
                  title={selectedRoute?.id === route.id ? "Selected" : "Select"}
                  onPress={() => {
                    setSelectedRoute(route);
                    setShowRouteSelector(false);
                  }}
                  variant={selectedRoute?.id === route.id ? 'primary' : 'secondary'}
                  size="small"
                  style={styles.selectButton}
                />
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyStateIcon}>
                <Ionicons name="map-outline" size={48} color={colors.gray400} />
              </View>
              <BodyText style={styles.emptyStateText}>
                No routes available
              </BodyText>
              <BodyText style={styles.emptyStateSubtext}>
                Please contact your operator or administrator
              </BodyText>
            </View>
          )}
        </ScrollView>
        
        <View style={styles.selectorActions}>
          <Button
            title="Refresh"
            onPress={loadAvailableRoutes}
            variant="secondary"
            style={styles.actionButton}
          />
        </View>
      </Card>
    );
  };

  const renderLocationStatus = () => {
    if (!realtimeActiveTrip) return null;

    return (
      <Card style={styles.locationCard} padding="large">
        <View style={styles.locationHeader}>
          <Heading2 style={styles.locationTitle}>Location Tracking</Heading2>
          <BodyText style={styles.locationSubtitle}>
            {isTracking ? 'Sharing location with passengers' : 'Location sharing stopped'}
          </BodyText>
        </View>
        
        <View style={styles.locationInfo}>
          <View style={styles.locationRow}>
            <Ionicons 
              name={isTracking ? 'location' : 'location-outline'} 
              size={20} 
              color={isTracking ? colors.success : colors.gray4} 
            />
            <BodyText style={styles.locationText}>
              Status: {isTracking ? 'Active' : 'Stopped'}
            </BodyText>
          </View>
          
          <View style={styles.locationRow}>
            <Ionicons 
              name={isVisible ? 'eye' : 'eye-off'} 
              size={20} 
              color={isVisible ? colors.primary : colors.gray4} 
            />
            <BodyText style={styles.locationText}>
              Visibility: {isVisible ? 'Visible to passengers' : 'Hidden'}
            </BodyText>
          </View>

          {currentLocation && (
            <View style={styles.locationRow}>
              <Ionicons name="navigate" size={20} color={colors.textSecondary} />
              <BodyText style={styles.locationText}>
                Accuracy: {currentLocation.accuracy?.toFixed(0) || 'N/A'}m
              </BodyText>
            </View>
          )}

        </View>

        <View style={styles.locationActions}>
          <Button
            title={isTracking ? 'Stop Tracking' : 'Start Tracking'}
            onPress={isTracking ? stopTracking : startTracking}
            variant={isTracking ? 'secondary' : 'primary'}
            style={styles.locationButton}
            disabled={!hasPermission}
          />
          
          <Button
            title={isVisible ? 'Hide Location' : 'Show Location'}
            onPress={toggleVisibility}
            variant="secondary"
            style={styles.locationButton}
            disabled={!isTracking}
          />
        </View>

        {locationError && (
          <View style={styles.errorContainer}>
            <Ionicons name="warning" size={16} color={colors.error} />
            <BodyText style={styles.errorText}>{locationError}</BodyText>
          </View>
        )}
      </Card>
    );
  };



  const renderVehicleRouteSelectors = () => {
    if (realtimeActiveTrip) return null;

    return (
      <View style={styles.selectorButtonsContainer}>
        <Button
          title={selectedVehicle ? selectedVehicle.plate_number : 'Select Vehicle'}
          onPress={() => {
            setShowVehicleSelector(true);
            loadAvailableVehicles();
          }}
          variant={selectedVehicle ? 'primary' : 'secondary'}
          style={styles.selectorButton}
        />
        
        <Button
          title={selectedRoute ? selectedRoute.route_code : 'Select Route'}
          onPress={() => {
            setShowRouteSelector(true);
            loadAvailableRoutes();
          }}
          variant={selectedRoute ? 'primary' : 'secondary'}
          style={styles.selectorButton}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Modern Header */}
      <Animated.View 
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [
              { translateY: slideAnim },
              { scale: scaleAnim }
            ],
          },
        ]}
      >
        <View style={styles.headerContent}>
          <View style={styles.welcomeSection}>
            <BodyText style={styles.welcomeText}>Good {getTimeOfDay()}</BodyText>
            <Heading1 style={styles.title}>{user?.profile?.full_name || 'Driver'}</Heading1>
          </View>
          <View style={styles.statusSection}>
            <DriverStatusIndicator
              status={realtimeActiveTrip ? 'on_trip' : 'available'}
              size="small"
              showText={false}
              animated={true}
            />
            <BodyText style={styles.statusText}>
              {realtimeActiveTrip ? 'On Trip' : 'Available'}
            </BodyText>
          </View>
        </View>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        <Animated.View 
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Main Action Card */}
          {renderMainActionCard()}
          
          {/* Vehicle/Route Selectors (when not active) */}
          {renderVehicleRouteSelectors()}
          
          {/* Trip Information (when active) */}
          {realtimeActiveTrip && renderTripInfo()}
          
          {/* Quick Stats */}
          {realtimeActiveTrip && renderQuickStats()}
          
          
          {/* Selectors (modals) */}
          {renderVehicleSelector()}
          {renderRouteSelector()}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA', // Light gray background
  },
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomColor: colors.gray2,
    borderBottomWidth: 0.5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeSection: {
    flex: 1,
  },
  screenTitle: {
    fontSize: typography.fontSize.largeTitle,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  welcomeText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.largeTitle,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: -0.5,
  },
  statusSection: {
    alignItems: 'center',
  },
  statusText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginTop: spacing.xs,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
  },
  // Main Action Card Styles
  mainActionCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.white,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderRadius: borderRadius.xl,
    borderWidth: 0,
  },
  mainActionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mainActionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  mainActionContent: {
    flex: 1,
  },
  mainActionTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.xs,
  },
  mainActionSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.md,
  },
  startButton: {
    backgroundColor: colors.success,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
  },
  endTripButton: {
    backgroundColor: colors.error + '15',
    borderColor: colors.error,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
  },
  // Selector Buttons
  selectorButtonsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  selectorButton: {
    flex: 1,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
  },
  // Trip Info Card
  tripInfoCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.white,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderRadius: borderRadius.lg,
  },
  tripInfoHeader: {
    marginBottom: spacing.lg,
  },
  tripInfoTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
  },
  tripInfoGrid: {
    gap: spacing.md,
  },
  tripInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  tripInfoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  tripInfoContent: {
    flex: 1,
  },
  tripInfoLabel: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.xs,
  },
  tripInfoValue: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },
  // Quick Stats
  quickStatsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    gap: spacing.md,
  },
  quickStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  quickStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  quickStatLabel: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.xs,
  },
  quickStatValue: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },
  quickStatSubtext: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.xs,
    marginTop: spacing.xs,
  },
  shiftCard: {
    marginBottom: spacing.lg,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderRadius: borderRadius.xxl,
    borderWidth: 0.5,
    borderColor: colors.gray2,
  },
  shiftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  shiftStatus: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  statusIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  statusTextContainer: {
    flex: 1,
  },
  shiftStatusText: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  endShiftButton: {
    backgroundColor: colors.error + '10',
    borderColor: colors.error,
  },
  shiftSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  tripInfo: {
    marginTop: spacing.md,
  },
  infoSection: {
    backgroundColor: colors.gray100,
    borderRadius: 12,
    padding: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  infoIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    marginBottom: spacing.xs,
  },
  infoValue: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },
  actionsCard: {
    marginBottom: spacing.lg,
  },
  locationCard: {
    marginBottom: spacing.lg,
  },
  locationHeader: {
    marginBottom: spacing.md,
  },
  locationTitle: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  locationSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.caption1,
  },
  locationInfo: {
    marginBottom: spacing.lg,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  locationText: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.body,
  },
  locationActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  locationButton: {
    flex: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.error + '10',
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
  },
  errorText: {
    color: colors.error,
    fontSize: typography.fontSize.caption1,
    flex: 1,
  },
  actionsHeader: {
    marginBottom: spacing.lg,
  },
  actionsTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  actionsSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  actionButtons: {
    gap: spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: 12,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  actionButton: {
    flex: 1,
  },
  startShiftContainer: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  startShiftButton: {
    backgroundColor: colors.success,
    borderRadius: 12,
  },
  selectorCard: {
    marginBottom: spacing.lg,
    maxHeight: '80%', // Use percentage for better responsiveness
    minHeight: 400, // Ensure minimum usable height
  },
  selectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  selectorTitleContainer: {
    flex: 1,
  },
  selectorTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  selectorSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  closeButton: {
    marginLeft: spacing.md,
  },
  selectorList: {
    maxHeight: 450, // Reasonable max height
    marginBottom: spacing.lg,
    flexGrow: 1, // Allow it to grow if needed
  },
  selectorItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.gray100,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  vehicleIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  vehicleDetails: {
    flex: 1,
  },
  vehiclePlate: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  vehicleCapacity: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  vehicleBody: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  routeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  routeIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  routeDetails: {
    flex: 1,
  },
  routeCode: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  routeName: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  routeDistance: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  selectButton: {
    minWidth: 80,
  },
  selectorActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  emptyState: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyStateIcon: {
    marginBottom: spacing.md,
  },
  emptyStateText: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  emptyStateSubtext: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
});
