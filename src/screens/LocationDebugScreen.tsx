import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../api/supabase';
import { colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';
import { useLiveLocation } from '../hooks/useLiveLocation';

interface LocationRecord {
  id: string;
  latitude: number;
  longitude: number;
  updated_at: string;
  user_id?: string;
  passenger_id?: string;
}

export default function LocationDebugScreen() {
  const { user } = useAuth();
  const [driverLocations, setDriverLocations] = useState<LocationRecord[]>([]);
  const [passengerLocations, setPassengerLocations] = useState<LocationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Location tracking hook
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
    enabled: true,
    updateInterval: 3000, // 3 seconds for testing
    distanceInterval: 1, // 1 meter for testing
    isVisible: true
  });

  // Load location data from database
  const loadLocationData = async () => {
    setIsLoading(true);
    try {
      // Load driver locations
      const { data: driverData, error: driverError } = await supabase
        .from('driver_locations')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(10);

      if (driverError) {
        console.error('Error loading driver locations:', driverError);
      } else {
        setDriverLocations(driverData || []);
      }

      // Load passenger locations
      const { data: passengerData, error: passengerError } = await supabase
        .from('passenger_locations')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(10);

      if (passengerError) {
        console.error('Error loading passenger locations:', passengerError);
      } else {
        setPassengerLocations(passengerData || []);
      }
    } catch (error) {
      console.error('Error loading location data:', error);
      Alert.alert('Error', 'Failed to load location data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLocationData();
    
    // Refresh every 5 seconds
    const interval = setInterval(loadLocationData, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const formatCoordinates = (lat: number, lng: number) => {
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Location Tracking Debug</Text>
        <Text style={styles.subtitle}>User: {user?.profile?.role} - {user?.profile?.full_name}</Text>
      </View>

      {/* Current Location Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current Location Status</Text>
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Tracking:</Text>
            <View style={[styles.statusBadge, isTracking ? styles.activeBadge : styles.inactiveBadge]}>
              <Text style={[styles.statusText, isTracking ? styles.activeText : styles.inactiveText]}>
                {isTracking ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>
          
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Permission:</Text>
            <View style={[styles.statusBadge, hasPermission ? styles.activeBadge : styles.inactiveBadge]}>
              <Text style={[styles.statusText, hasPermission ? styles.activeText : styles.inactiveText]}>
                {hasPermission ? 'Granted' : 'Denied'}
              </Text>
            </View>
          </View>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Visible:</Text>
            <View style={[styles.statusBadge, isVisible ? styles.activeBadge : styles.inactiveBadge]}>
              <Text style={[styles.statusText, isVisible ? styles.activeText : styles.inactiveText]}>
                {isVisible ? 'Yes' : 'No'}
              </Text>
            </View>
          </View>

          {currentLocation && (
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Current Location:</Text>
              <Text style={styles.coordinates}>
                {formatCoordinates(currentLocation.latitude, currentLocation.longitude)}
              </Text>
            </View>
          )}

          {locationError && (
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Error:</Text>
              <Text style={styles.errorText}>{locationError}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Controls */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Controls</Text>
        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={[styles.controlButton, isTracking ? styles.stopButton : styles.startButton]}
            onPress={isTracking ? stopTracking : startTracking}
          >
            <Ionicons 
              name={isTracking ? 'stop' : 'play'} 
              size={20} 
              color={colors.white} 
            />
            <Text style={styles.controlButtonText}>
              {isTracking ? 'Stop Tracking' : 'Start Tracking'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, styles.toggleButton]}
            onPress={toggleVisibility}
          >
            <Ionicons 
              name={isVisible ? 'eye' : 'eye-off'} 
              size={20} 
              color={colors.white} 
            />
            <Text style={styles.controlButtonText}>
              {isVisible ? 'Hide Location' : 'Show Location'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Driver Locations */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Driver Locations ({driverLocations.length})</Text>
          <TouchableOpacity onPress={loadLocationData} disabled={isLoading}>
            <Ionicons name="refresh" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
        
        {driverLocations.length === 0 ? (
          <Text style={styles.emptyText}>No driver locations found</Text>
        ) : (
          driverLocations.map((location) => (
            <View key={location.id} style={styles.locationCard}>
              <Text style={styles.locationTitle}>Driver Location</Text>
              <Text style={styles.locationCoords}>
                {formatCoordinates(location.latitude, location.longitude)}
              </Text>
              <Text style={styles.locationTime}>
                Updated: {formatTime(location.updated_at)}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Passenger Locations */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Passenger Locations ({passengerLocations.length})</Text>
          <TouchableOpacity onPress={loadLocationData} disabled={isLoading}>
            <Ionicons name="refresh" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
        
        {passengerLocations.length === 0 ? (
          <Text style={styles.emptyText}>No passenger locations found</Text>
        ) : (
          passengerLocations.map((location) => (
            <View key={location.id} style={styles.locationCard}>
              <Text style={styles.locationTitle}>Passenger Location</Text>
              <Text style={styles.locationCoords}>
                {formatCoordinates(location.latitude, location.longitude)}
              </Text>
              <Text style={styles.locationTime}>
                Updated: {formatTime(location.updated_at)}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: spacing.lg,
    backgroundColor: colors.primary,
  },
  title: {
    ...typography.h1,
    color: colors.white,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.white,
    opacity: 0.9,
  },
  section: {
    padding: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  statusCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statusLabel: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  activeBadge: {
    backgroundColor: colors.success,
  },
  inactiveBadge: {
    backgroundColor: colors.error,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '600',
  },
  activeText: {
    color: colors.white,
  },
  inactiveText: {
    color: colors.white,
  },
  coordinates: {
    ...typography.caption,
    color: colors.text,
    fontFamily: 'monospace',
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    flex: 1,
    textAlign: 'right',
  },
  controlsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  controlButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
  },
  startButton: {
    backgroundColor: colors.success,
  },
  stopButton: {
    backgroundColor: colors.error,
  },
  toggleButton: {
    backgroundColor: colors.primary,
  },
  controlButtonText: {
    ...typography.body,
    color: colors.white,
    fontWeight: '600',
  },
  locationCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  locationTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  locationCoords: {
    ...typography.caption,
    color: colors.text,
    fontFamily: 'monospace',
    marginBottom: spacing.xs,
  },
  locationTime: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
