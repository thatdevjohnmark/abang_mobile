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
 * Example usage for Passenger App
 * 
 * This component demonstrates how passengers can:
 * 1. Continuously track their own location
 * 2. See all drivers' locations in real-time
 * 3. Toggle location sharing visibility
 * 4. View location data on a map
 */
export default function PassengerLocationExample() {
  const [showMap, setShowMap] = useState(false);

  // Hook for tracking passenger's own location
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
    updateInterval: 5000, // Update every 5 seconds
    distanceInterval: 5, // Update every 5 meters
    isVisible: true // Start as visible
  });

  // Hook for receiving drivers' locations
  const {
    locations: driverLocations,
    isLoading,
    error: realtimeError,
    refresh
  } = useRealtimeLocations({
    enabled: true,
    includeUserInfo: true
  });

  const handleStartSharing = () => {
    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Location permission is required to share your location. Please enable location access in your device settings.'
      );
      return;
    }

    if (!isTracking) {
      startTracking();
      Alert.alert('Location Sharing Started', 'Drivers can now see your location to provide better service.');
    } else {
      Alert.alert('Already Sharing', 'Location sharing is already active.');
    }
  };

  const handleStopSharing = () => {
    stopTracking();
    Alert.alert('Location Sharing Stopped', 'Your location is no longer visible to drivers.');
  };

  const handleToggleVisibility = () => {
    toggleVisibility();
    Alert.alert(
      'Visibility Updated',
      `Your location is now ${isVisible ? 'hidden from' : 'visible to'} drivers.`
    );
  };

  const handleRequestRide = (driverId: string) => {
    Alert.alert(
      'Request Ride',
      'This would normally send a ride request to the selected driver. In a real app, this would integrate with your booking system.',
      [{ text: 'OK' }]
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
            <Text style={styles.title}>Passenger Location Sharing</Text>
            <Text style={styles.subtitle}>Share your location and find nearby drivers</Text>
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
                  {isTracking ? 'Sharing Active' : 'Sharing Stopped'}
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
                  {isVisible ? 'Visible to drivers' : 'Hidden from drivers'}
                </Text>
              </View>
            </View>
          </View>

          {/* Driver Locations */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Available Drivers ({driverLocations.length})
            </Text>
            
            {isLoading ? (
              <View style={styles.loadingCard}>
                <Text style={styles.loadingText}>Loading driver locations...</Text>
              </View>
            ) : driverLocations.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="car-outline" size={48} color={colors.gray4} />
                <Text style={styles.emptyText}>No drivers available</Text>
                <Text style={styles.emptySubtext}>Try refreshing or check back later</Text>
              </View>
            ) : (
              driverLocations.map((driver) => (
                <View key={driver.user_id} style={styles.driverCard}>
                  <View style={styles.driverHeader}>
                    <View style={styles.driverInfo}>
                      <Ionicons name="car" size={20} color={colors.primary} />
                      <Text style={styles.driverName}>
                        {driver.user?.full_name || 'Unknown Driver'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.requestButton}
                      onPress={() => handleRequestRide(driver.user_id)}
                    >
                      <Text style={styles.requestButtonText}>Request</Text>
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.driverLocation}>
                    <Text style={styles.locationText}>
                      Lat: {driver.latitude.toFixed(6)}
                    </Text>
                    <Text style={styles.locationText}>
                      Lng: {driver.longitude.toFixed(6)}
                    </Text>
                    <Text style={styles.locationText}>
                      Updated: {new Date(driver.updated_at).toLocaleTimeString()}
                    </Text>
                  </View>

                  {/* Distance calculation would go here in a real app */}
                  <View style={styles.distanceInfo}>
                    <Ionicons name="time" size={16} color={colors.textSecondary} />
                    <Text style={styles.distanceText}>
                      Last seen {Math.floor((Date.now() - new Date(driver.updated_at).getTime()) / 60000)} minutes ago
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
              onPress={handleStartSharing}
              disabled={isTracking}
            >
              <Ionicons name="share" size={20} color="white" />
              <Text style={styles.buttonText}>Start Sharing</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.error }]}
              onPress={handleStopSharing}
              disabled={!isTracking}
            >
              <Ionicons name="stop" size={20} color="white" />
              <Text style={styles.buttonText}>Stop Sharing</Text>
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
    fontWeight: typography.fontWeight.medium,
  },
  emptySubtext: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  driverCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  driverHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  driverName: {
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  requestButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 6,
  },
  requestButtonText: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.semibold,
    color: 'white',
  },
  driverLocation: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  distanceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderColor: colors.gray2,
  },
  distanceText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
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
