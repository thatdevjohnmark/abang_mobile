import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import RealtimeLocationMap from '../components/RealtimeLocationMap';
import { colors, spacing, typography } from '../config/theme';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';

/**
 * Example usage for Driver App
 * 
 * This component demonstrates how drivers can:
 * 1. Continuously track their own location
 * 2. See all passengers' locations in real-time
 * 3. Toggle location sharing visibility
 * 4. View location data on a map
 */
export default function DriverLocationExample() {
  const [showMap, setShowMap] = useState(false);

  // Hook for tracking driver's own location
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
    enabled: true, // Auto-start tracking
    updateInterval: 5000, // Update every 5 seconds
    distanceInterval: 5, // Update every 5 meters
    isVisible: true // Start as visible
  });

  // Hook for receiving passengers' locations
  const {
    locations: passengerLocations,
    isLoading,
    error: realtimeError,
    refresh
  } = useRealtimeLocations({
    enabled: true,
    includeUserInfo: true
  });

  const handleStartTrip = () => {
    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Location permission is required to start tracking. Please enable location access in your device settings.'
      );
      return;
    }

    if (!isTracking) {
      startTracking();
      Alert.alert('Trip Started', 'Location tracking has been enabled. Passengers can now see your location.');
    } else {
      Alert.alert('Already Tracking', 'Location tracking is already active.');
    }
  };

  const handleEndTrip = () => {
    stopTracking();
    Alert.alert('Trip Ended', 'Location tracking has been disabled.');
  };

  const handleToggleVisibility = () => {
    toggleVisibility();
    Alert.alert(
      'Visibility Updated',
      `Your location is now ${isVisible ? 'hidden from' : 'visible to'} passengers.`
    );
  };

  return (
    <View style={styles.container}>
      {showMap ? (
        <RealtimeLocationMap
          enabled={true}
          showControls={true}
        />
      ) : (
        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>Driver Location Tracking</Text>
            <Text style={styles.subtitle}>Track your location and see passengers</Text>
          </View>

          {/* Current Location Status */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Location</Text>
            
            <View style={styles.statusCard}>
              <View style={styles.statusRow}>
                <Ionicons 
                  name={isTracking ? 'location' : 'location-outline'} 
                  size={24} 
                  color={isTracking ? colors.success : colors.gray4} 
                />
                <Text style={styles.statusText}>
                  {isTracking ? 'Tracking Active' : 'Tracking Stopped'}
                </Text>
              </View>

              {currentLocation && (
                <View style={styles.locationInfo}>
                  <Text style={styles.locationText}>
                    Lat: {currentLocation.latitude.toFixed(6)}
                  </Text>
                  <Text style={styles.locationText}>
                    Lng: {currentLocation.longitude.toFixed(6)}
                  </Text>
                  <Text style={styles.locationText}>
                    Accuracy: {currentLocation.accuracy?.toFixed(0) || 'N/A'}m
                  </Text>
                  <Text style={styles.locationText}>
                    Updated: {currentLocation.timestamp.toLocaleTimeString()}
                  </Text>
                </View>
              )}

              <View style={styles.statusRow}>
                <Ionicons 
                  name={isVisible ? 'eye' : 'eye-off'} 
                  size={20} 
                  color={isVisible ? colors.primary : colors.gray4} 
                />
                <Text style={styles.statusText}>
                  {isVisible ? 'Visible to passengers' : 'Hidden from passengers'}
                </Text>
              </View>
            </View>
          </View>

          {/* Passenger Locations */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Nearby Passengers ({passengerLocations.length})
            </Text>
            
            {isLoading ? (
              <View style={styles.loadingCard}>
                <Text style={styles.loadingText}>Loading passenger locations...</Text>
              </View>
            ) : passengerLocations.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="people-outline" size={48} color={colors.gray4} />
                <Text style={styles.emptyText}>No passengers nearby</Text>
              </View>
            ) : (
              passengerLocations.map((passenger) => (
                <View key={passenger.user_id} style={styles.passengerCard}>
                  <View style={styles.passengerHeader}>
                    <Ionicons name="person" size={20} color={colors.primary} />
                    <Text style={styles.passengerName}>
                      {passenger.user?.full_name || 'Unknown Passenger'}
                    </Text>
                  </View>
                  
                  <View style={styles.passengerLocation}>
                    <Text style={styles.locationText}>
                      Lat: {passenger.latitude.toFixed(6)}
                    </Text>
                    <Text style={styles.locationText}>
                      Lng: {passenger.longitude.toFixed(6)}
                    </Text>
                    <Text style={styles.locationText}>
                      Updated: {new Date(passenger.updated_at).toLocaleTimeString()}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Error Messages */}
          {locationError && (
            <View style={styles.errorCard}>
              <Ionicons name="warning" size={20} color={colors.error} />
              <Text style={styles.errorText}>Location Error: {locationError}</Text>
            </View>
          )}

          {realtimeError && (
            <View style={styles.errorCard}>
              <Ionicons name="warning" size={20} color={colors.error} />
              <Text style={styles.errorText}>Realtime Error: {realtimeError}</Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.success }]}
              onPress={handleStartTrip}
              disabled={isTracking}
            >
              <Ionicons name="play" size={20} color="white" />
              <Text style={styles.buttonText}>Start Trip</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.error }]}
              onPress={handleEndTrip}
              disabled={!isTracking}
            >
              <Ionicons name="stop" size={20} color="white" />
              <Text style={styles.buttonText}>End Trip</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={handleToggleVisibility}
              disabled={!isTracking}
            >
              <Ionicons name={isVisible ? 'eye-off' : 'eye'} size={20} color="white" />
              <Text style={styles.buttonText}>
                {isVisible ? 'Hide Location' : 'Show Location'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.systemPurple }]}
              onPress={() => setShowMap(!showMap)}
            >
              <Ionicons name="map" size={20} color="white" />
              <Text style={styles.buttonText}>
                {showMap ? 'Hide Map' : 'Show Map'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: typography.fontSize.title1,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: typography.fontSize.title2,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  statusText: {
    fontSize: typography.fontSize.body,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
  },
  locationInfo: {
    marginVertical: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.gray2,
  },
  locationText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    fontFamily: 'monospace',
    marginBottom: spacing.xs,
  },
  loadingCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  loadingText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  emptyText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  passengerCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  passengerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  passengerName: {
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  passengerLocation: {
    marginTop: spacing.sm,
  },
  errorCard: {
    backgroundColor: colors.error + '10',
    borderRadius: 12,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.error + '30',
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: typography.fontSize.body,
    color: colors.error,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    flex: 1,
    minWidth: '45%',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.semibold,
    color: 'white',
  },
});
