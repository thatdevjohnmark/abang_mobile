import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../api/supabase';
import PassengerTripModal from '../components/PassengerTripModal';
import ReactNativeMapView from '../components/ReactNativeMapView';
import { colors, spacing, typography } from '../config/theme';
import { TripWithLocation, useActiveTripsWithLocation } from '../hooks/useActiveTripsWithLocation';
import { useAuth } from '../hooks/useAuth';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { usePassengerTripCalculations } from '../hooks/usePassengerTripCalculations';
import PassengerBoardedScreen from './PassengerBoardedScreen';

const { width, height } = Dimensions.get('window');

export default function PassengerHomeScreen() {
  const { user } = useAuth();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  // Trip modal state
  const [showTripModal, setShowTripModal] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [boardedTripId, setBoardedTripId] = useState<string | null>(null);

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
    enabled: true, // ✅ FIXED: Auto-start to get user location
    updateInterval: 5000,
    distanceInterval: 5,
    isVisible: true
  });

  // Speed and ETA calculations (only for selected trip)
  const {
    formattedSpeed,
    formattedETA,
    isLoading: calculatingMetrics,
    error: calculationError,
  } = usePassengerTripCalculations(selectedTripId || undefined);

  // Hook for receiving active trips with location data
  const {
    activeTrips,
    isLoading: loadingTrips,
    error: tripsError,
    refresh: refreshTrips
  } = useActiveTripsWithLocation({
    enabled: true
  });

  useEffect(() => {
    // Start entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Check if passenger is already on a trip when component loads
  useEffect(() => {
    const checkCurrentTrip = async () => {
      if (!user?.id) return;

      try {
        const { data, error } = await supabase
          .from('passenger_trips')
          .select('trip_id')
          .eq('passenger_id', user.id)
          .eq('status', 'onboard')
          .single();

        if (data && !error) {
          setBoardedTripId(data.trip_id);
        }
      } catch (error) {
        // No current trip found, which is fine
        console.log('No current trip found for passenger');
      }
    };

    checkCurrentTrip();
  }, [user?.id]);


  const handleStartSharing = () => {
    if (!hasPermission) {
      Alert.alert(
        'Location Permission Required',
        'Please enable location access in your device settings to share your location with drivers.',
        [{ text: 'OK' }]
      );
      return;
    }

    if (!isTracking) {
      startTracking();
      Alert.alert(
        'Location Sharing Started',
        'Drivers can now see your location to provide better service.',
        [{ text: 'Great!' }]
      );
    }
  };

  const handleStopSharing = () => {
    stopTracking();
    Alert.alert(
      'Location Sharing Stopped',
      'Your location is no longer visible to drivers.',
      [{ text: 'OK' }]
    );
  };

  const handleToggleVisibility = () => {
    toggleVisibility();
    Alert.alert(
      'Visibility Updated',
      `Your location is now ${isVisible ? 'hidden from' : 'visible to'} drivers.`,
      [{ text: 'OK' }]
    );
  };

  const handleFindRides = () => {
    if ((activeTrips?.length || 0) === 0) {
      Alert.alert(
        'No Drivers Available',
        'There are no drivers available in your area right now. Please try again later.',
        [{ text: 'OK' }]
      );
      return;
    }
    setShowTripModal(true);
  };

  const handleTripSelect = (trip: TripWithLocation) => {
    console.log('Trip selected:', trip);
    setSelectedTripId(trip.id);
    
    // Show trip info popup with Board This Trip option
    Alert.alert(
      'Trip Details',
      `Driver: ${trip.driver.full_name}\n` +
      `Route: ${trip.route?.full_route_name || 'N/A'}\n` +
      `Vehicle: ${trip.vehicle?.plate_number || 'N/A'} (${trip.vehicle?.body_number || 'N/A'})\n` +
      `Passengers: ${trip.onboard_passengers}/${trip.vehicle?.capacity || 'N/A'}\n` +
      `Status: ${trip.status}\n` +
      `Current Speed: ${formattedSpeed}\n` +
      `ETA to You: ${formattedETA}\n` +
      `Started: ${trip.started_at ? new Date(trip.started_at).toLocaleTimeString() : 'N/A'}`,
      [
        { 
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            setTimeout(() => setSelectedTripId(null), 1000);
          }
        },
        { 
          text: 'Board This Trip',
          onPress: () => handleBoardTrip(trip)
        }
      ]
    );
  };

  const handleBoardTrip = async (trip: TripWithLocation) => {
    try {
      console.log('Boarding trip:', trip.id);
      
      // Create passenger_trip record with status = 'onboard'
      let data, error;
      
      try {
        const result = await supabase
          .from('passenger_trips')
          .insert({
            trip_id: trip.id,
            passenger_id: user?.id,
            status: 'onboard',
            boarded_at: new Date().toISOString()
          })
          .select()
          .single();
        
        data = result.data;
        error = result.error;
      } catch (insertError: any) {
        console.error('Insert error:', insertError);
        error = insertError;
      }

      if (error) {
        console.error('Error boarding trip:', error);
        Alert.alert('Error', 'Failed to board trip. Please try again.');
        return;
      }

      console.log('Successfully boarded trip:', data);
      
      // Update trip passenger count
      const { error: updateError } = await supabase
        .from('trips')
        .update({ 
          onboard_passengers: trip.onboard_passengers + 1,
          updated_at: new Date().toISOString()
        })
        .eq('id', trip.id);

      if (updateError) {
        console.error('Error updating passenger count:', updateError);
      }

      Alert.alert(
        'Success!',
        `You have successfully boarded ${trip.driver.full_name}'s trip.`,
        [{ 
          text: 'OK',
          onPress: () => {
            // Navigate to Boarded Mode (Live Map + Trip Details)
            setBoardedTripId(trip.id);
          }
        }]
      );

    } catch (error) {
      console.error('Exception boarding trip:', error);
      Alert.alert('Error', 'Failed to board trip. Please try again.');
    }
  };

  const handleSelectTrip = (trip: any) => {
    Alert.alert(
      'Ride Requested',
      `Your ride request has been sent to ${trip.driverName}. They will contact you shortly.`,
      [{ text: 'Great!' }]
    );
  };

  const handleTripFinished = () => {
    setBoardedTripId(null);
    // Refresh the trips to show updated passenger counts
    // The useActiveTripsWithLocation hook will automatically refresh
  };


  // If passenger is on a trip, show the boarded screen
  if (boardedTripId) {
    return (
      <PassengerBoardedScreen 
        tripId={boardedTripId} 
        onTripFinished={handleTripFinished}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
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
          <View style={styles.greetingContainer}>
            <Text style={styles.screenTitle}>Home</Text>
            <Text style={styles.greeting}>Hello, {user?.profile?.full_name || 'Passenger'}!</Text>
            <Text style={styles.subGreeting}>Find your perfect ride</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.profileButton}>
              <Ionicons name="person-circle" size={32} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {/* Map Container */}
      <View style={styles.mapContainer}>
        <ReactNativeMapView
          style={styles.map}
          onTripSelect={handleTripSelect}
          showUserLocation={true}
          showTrips={true}
        />

        {/* Map Controls */}
        <View style={styles.mapControls}>
          <TouchableOpacity 
            style={styles.mapControlButton}
            onPress={refreshTrips}
          >
            <Ionicons name="refresh" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Status Indicators */}
        <View style={styles.statusIndicators}>
          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <Ionicons name="car" size={16} color={colors.primary} />
              <Text style={styles.statusText}>
                {activeTrips?.length || 0} active trip{(activeTrips?.length || 0) !== 1 ? 's' : ''} available
              </Text>
            </View>
          </View>

          {isTracking && (
            <View style={styles.statusCard}>
              <View style={styles.statusRow}>
                <Ionicons 
                  name={isVisible ? 'eye' : 'eye-off'} 
                  size={16} 
                  color={isVisible ? colors.success : colors.gray4} 
                />
                <Text style={styles.statusText}>
                  Location: {isVisible ? 'Sharing' : 'Hidden'}
                </Text>
              </View>
            </View>
          )}

        </View>
      </View>

      {/* Bottom Action Panel */}
      <Animated.View 
        style={[
          styles.bottomPanel,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <View style={styles.actionButtons}>
          {/* Location Sharing Button */}
          <TouchableOpacity
            style={[
              styles.primaryButton,
              { backgroundColor: isTracking ? colors.error : colors.primary }
            ]}
            onPress={isTracking ? handleStopSharing : handleStartSharing}
            disabled={!hasPermission}
          >
            <Ionicons 
              name={isTracking ? 'location' : 'location-outline'} 
              size={24} 
              color="white" 
            />
            <Text style={styles.primaryButtonText}>
              {isTracking ? 'Stop Sharing' : 'Share Location'}
            </Text>
          </TouchableOpacity>

          {/* Visibility Toggle Button - Always available */}
          <TouchableOpacity
              style={[
                styles.secondaryButton,
                { backgroundColor: isVisible ? colors.success : colors.gray4 }
              ]}
              onPress={handleToggleVisibility}
            >
              <Ionicons 
                name={isVisible ? 'eye' : 'eye-off'} 
                size={20} 
                color="white" 
              />
              <Text style={styles.secondaryButtonText}>
                {isVisible ? 'Visible' : 'Hidden'}
              </Text>
            </TouchableOpacity>
        </View>

        {/* Quick Actions */}

      </Animated.View>

      {/* Error Messages */}
      {locationError && (
        <View style={styles.errorBanner}>
          <Ionicons name="warning" size={20} color={colors.error} />
          <Text style={styles.errorText}>{locationError}</Text>
        </View>
      )}

      {tripsError && (
        <View style={styles.errorBanner}>
          <Ionicons name="warning" size={20} color={colors.error} />
          <Text style={styles.errorText}>Trips loading issue: {tripsError}</Text>
        </View>
      )}

      {/* Trip Selection Modal */}
      <PassengerTripModal
        visible={showTripModal}
        onClose={() => setShowTripModal(false)}
        onSelectTrip={handleSelectTrip}
        nearbyDrivers={activeTrips}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
  greetingContainer: {
    flex: 1,
  },
  screenTitle: {
    fontSize: typography.fontSize.largeTitle,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  greeting: {
    fontSize: typography.fontSize.title2,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
  },
  subGreeting: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileButton: {
    padding: spacing.sm,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
    width: width,
    height: height * 0.6, // Take up 60% of screen height
  },
  mapControls: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    flexDirection: 'column',
    gap: spacing.sm,
  },
  mapControlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statusIndicators: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    gap: spacing.sm,
  },
  statusCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusText: {
    color: 'white',
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
  },
  driverMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  userLocationMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  bottomPanel: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.gray2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.semibold,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    minWidth: 100,
  },
  secondaryButtonText: {
    color: 'white',
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  quickActionButton: {
    alignItems: 'center',
    padding: spacing.sm,
    minWidth: 60,
  },
  quickActionText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  errorBanner: {
    position: 'absolute',
    top: 100,
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.error + '20',
    borderColor: colors.error,
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorText: {
    color: colors.error,
    fontSize: typography.fontSize.caption1,
    flex: 1,
  },
});
