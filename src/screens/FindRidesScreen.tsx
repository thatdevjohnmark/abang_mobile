import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    Dimensions,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { Region } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../config/theme';
import { useActiveTripsWithLocation } from '../hooks/useActiveTripsWithLocation';
import { useAuth } from '../hooks/useAuth';
import { useLiveLocation } from '../hooks/useLiveLocation';

const { width, height } = Dimensions.get('window');

export default function FindRidesScreen() {
  const { user } = useAuth();
  const [mapRegion, setMapRegion] = useState<Region>({
    latitude: 0, // Will be updated with user location
    longitude: 0,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Selected trip state
  const [selectedTrip, setSelectedTrip] = useState<any>(null);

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
    enabled: false, // Don't auto-start, let user control
    updateInterval: 5000,
    distanceInterval: 5,
    isVisible: true
  });

  // Hook for receiving active trips with driver locations
  const {
    activeTrips,
    isLoading: loadingTrips,
    error: realtimeError,
    refresh: refreshDrivers
  } = useActiveTripsWithLocation({
    enabled: true
  });

  // Note: fetchActiveTrips function removed - now using useActiveTripsWithLocation hook

  useEffect(() => {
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
    ]).start();

    // Active trips are now fetched automatically by useActiveTripsWithLocation hook
  }, []);

  // Update map region when current location changes
  useEffect(() => {
    if (currentLocation) {
      setMapRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  }, [currentLocation]);

  const handleJoinTrip = (trip: any) => {
    Alert.alert(
      'Join Trip',
      `Do you want to join this trip?\n\nRoute: ${trip.route?.full_route_name || 'N/A'}\nDriver: ${trip.driver?.full_name || 'N/A'}\nVehicle: ${trip.vehicle?.plate_number || 'N/A'}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Join Trip', 
          onPress: () => {
            // Here you would implement the logic to join the trip
            Alert.alert(
              'Trip Joined',
              `You have successfully joined the trip. The driver will be notified.`,
              [{ text: 'OK' }]
            );
          }
        }
      ]
    );
  };

  const handleRefreshTrips = () => {
    refreshDrivers();
  };

  const centerOnUserLocation = () => {
    if (currentLocation) {
      setMapRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  };

  const renderTripCard = ({ item: trip }: { item: any }) => (
    <TouchableOpacity
      style={styles.tripCard}
      onPress={() => handleJoinTrip(trip)}
    >
      <View style={styles.tripHeader}>
        <View style={styles.tripInfo}>
          <Text style={styles.routeName}>
            {trip.route?.full_route_name || 'Unknown Route'}
          </Text>
          <Text style={styles.routeCode}>
            {trip.route?.route_code || 'N/A'}
          </Text>
        </View>
        <View style={styles.tripStatus}>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>Active</Text>
          </View>
        </View>
      </View>

      <View style={styles.tripDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="person" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            Driver: {trip.driver?.full_name || 'Unknown'}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="car" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            Vehicle: {trip.vehicle?.plate_number || 'N/A'}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="people" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            Capacity: {trip.onboard_passengers || 0}/{trip.vehicle?.capacity || 'N/A'}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="location" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            {trip.start_location} → {trip.end_location}
          </Text>
        </View>
        {trip.current_latitude && trip.current_longitude && (
          <View style={styles.detailRow}>
            <Ionicons name="navigate" size={16} color={colors.primary} />
            <Text style={styles.detailText}>
              Driver location: {trip.current_latitude.toFixed(4)}, {trip.current_longitude.toFixed(4)}
            </Text>
          </View>
        )}
        {trip.location_updated_at && (
          <View style={styles.detailRow}>
            <Ionicons name="time" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}>
              Location updated: {new Date(trip.location_updated_at).toLocaleTimeString()}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.tripActions}>
        <TouchableOpacity
          style={styles.joinButton}
          onPress={() => handleJoinTrip(trip)}
        >
          <Ionicons name="add-circle" size={20} color="white" />
          <Text style={styles.joinButtonText}>Join Trip</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <Animated.View 
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <View style={styles.headerContent}>
          <View style={styles.greetingContainer}>
            <Text style={styles.greeting}>Find Active Trips</Text>
            <Text style={styles.subGreeting}>
              {activeTrips?.length || 0} active trip{(activeTrips?.length || 0) !== 1 ? 's' : ''} available
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={handleRefreshTrips}
            >
              <Ionicons name="refresh" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {/* Active Trips List */}
      <View style={styles.tripsContainer}>
        {loadingTrips ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading active trips...</Text>
          </View>
        ) : (activeTrips?.length || 0) > 0 ? (
          <FlatList
            data={activeTrips || []}
            renderItem={renderTripCard}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.tripsList}
            showsVerticalScrollIndicator={false}
            refreshing={loadingTrips}
            onRefresh={handleRefreshTrips}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="car-outline" size={64} color={colors.gray4} />
            <Text style={styles.emptyTitle}>No Active Trips</Text>
            <Text style={styles.emptySubtitle}>
              There are no active trips available right now. Check back later!
            </Text>
            <TouchableOpacity
              style={styles.refreshButtonLarge}
              onPress={handleRefreshTrips}
            >
              <Ionicons name="refresh" size={20} color={colors.primary} />
              <Text style={styles.refreshButtonText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>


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
  refreshButton: {
    padding: spacing.sm,
  },
  tripsContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  tripsList: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    fontSize: typography.fontSize.title2,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  tripCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  tripInfo: {
    flex: 1,
  },
  routeName: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  routeCode: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    backgroundColor: colors.gray2,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  tripStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
  },
  tripDetails: {
    marginBottom: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  detailText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    flex: 1,
  },
  tripActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  joinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
  },
  joinButtonText: {
    color: 'white',
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.semibold,
  },
  refreshButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
  },
  refreshButtonText: {
    color: colors.primary,
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.medium,
  },
});
