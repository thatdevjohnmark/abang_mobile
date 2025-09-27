import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { colors, spacing } from '../config/theme';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { RealtimeLocationData, useRealtimeLocations } from '../hooks/useRealtimeLocations';

const { width, height } = Dimensions.get('window');

interface RealtimeLocationMapProps {
  enabled?: boolean;
  showControls?: boolean;
  initialRegion?: Region;
}

export default function RealtimeLocationMap({
  enabled = true,
  showControls = true,
  initialRegion
}: RealtimeLocationMapProps) {
  const [mapRegion, setMapRegion] = useState<Region>(
    initialRegion || {
      latitude: 0, // Will be updated with user location
      longitude: 0,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }
  );

  // Use the live location hook for current user's location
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
    enabled,
    updateInterval: 5000, // 5 seconds
    distanceInterval: 5, // 5 meters
  });

  // Use the realtime locations hook to get other users' locations
  const {
    locations: otherLocations,
    isLoading,
    error: realtimeError,
    refresh
  } = useRealtimeLocations({
    enabled,
    includeUserInfo: true
  });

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

  // Handle location errors
  useEffect(() => {
    if (locationError) {
      Alert.alert('Location Error', locationError);
    }
  }, [locationError]);

  // Handle realtime errors
  useEffect(() => {
    if (realtimeError) {
      console.error('Realtime error:', realtimeError);
    }
  }, [realtimeError]);

  // Get marker color based on user role
  const getMarkerColor = (location: RealtimeLocationData): string => {
    if (location.user?.role === 'driver') {
      return '#007AFF'; // Blue for drivers
    } else if (location.user?.role === 'passenger') {
      return '#34C759'; // Green for passengers
    }
    return '#FF9500'; // Orange for unknown
  };

  // Get marker icon based on user role
  const getMarkerIcon = (location: RealtimeLocationData): string => {
    if (location.user?.role === 'driver') {
      return 'car';
    } else if (location.user?.role === 'passenger') {
      return 'person';
    }
    return 'location';
  };

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        region={mapRegion}
        showsUserLocation={false} // We'll use custom markers
        showsMyLocationButton={false}
        showsCompass={true}
        showsScale={true}
        onRegionChangeComplete={setMapRegion}
      >
        {/* Current user's location marker */}
        {currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
            }}
            title="Your Location"
            description={`Accuracy: ${currentLocation.accuracy?.toFixed(0) || 'N/A'}m`}
            pinColor={isVisible ? '#FF3B30' : '#8E8E93'} // Red if visible, gray if hidden
          >
            <View style={[
              styles.currentUserMarker,
              { backgroundColor: isVisible ? '#FF3B30' : '#8E8E93' }
            ]}>
              <Ionicons name="person" size={20} color="white" />
            </View>
          </Marker>
        )}

        {/* Other users' location markers */}
        {otherLocations.map((location) => (
          <Marker
            key={location.user_id}
            coordinate={{
              latitude: location.latitude,
              longitude: location.longitude,
            }}
            title={location.user?.full_name || 'Unknown User'}
            description={`${location.user?.role || 'Unknown'} • Updated: ${new Date(location.updated_at).toLocaleTimeString()}`}
          >
            <View style={[
              styles.otherUserMarker,
              { backgroundColor: getMarkerColor(location) }
            ]}>
              <Ionicons 
                name={getMarkerIcon(location) as any} 
                size={16} 
                color="white" 
              />
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Control buttons */}
      {showControls && (
        <View style={styles.controls}>
          {/* Location tracking toggle */}
          <TouchableOpacity
            style={[
              styles.controlButton,
              { backgroundColor: isTracking ? colors.error : colors.success }
            ]}
            onPress={isTracking ? stopTracking : startTracking}
            disabled={!hasPermission}
          >
            <Ionicons 
              name={isTracking ? 'stop' : 'play'} 
              size={20} 
              color="white" 
            />
          </TouchableOpacity>

          {/* Visibility toggle */}
          <TouchableOpacity
            style={[
              styles.controlButton,
              { backgroundColor: isVisible ? colors.primary : colors.gray4 }
            ]}
            onPress={toggleVisibility}
            disabled={!isTracking}
          >
            <Ionicons 
              name={isVisible ? 'eye' : 'eye-off'} 
              size={20} 
              color="white" 
            />
          </TouchableOpacity>

          {/* Refresh button */}
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.warning }]}
            onPress={refresh}
          >
            <Ionicons name="refresh" size={20} color="white" />
          </TouchableOpacity>

          {/* Center on user location */}
          {currentLocation && (
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: colors.systemPurple }]}
              onPress={() => {
                setMapRegion({
                  latitude: currentLocation.latitude,
                  longitude: currentLocation.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                });
              }}
            >
              <Ionicons name="locate" size={20} color="white" />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Status indicator */}
      <View style={styles.statusBar}>
        <View style={styles.statusItem}>
          <View style={[
            styles.statusDot,
            { backgroundColor: isTracking ? colors.success : colors.error }
          ]} />
          <Text style={styles.statusText}>
            {isTracking ? 'Tracking' : 'Stopped'}
          </Text>
        </View>
        
        <View style={styles.statusItem}>
          <View style={[
            styles.statusDot,
            { backgroundColor: isVisible ? colors.primary : colors.gray4 }
          ]} />
          <Text style={styles.statusText}>
            {isVisible ? 'Visible' : 'Hidden'}
          </Text>
        </View>

        <Text style={styles.statusText}>
          {otherLocations?.length || 0} others online
        </Text>
      </View>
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
  controls: {
    position: 'absolute',
    top: 50,
    right: 15,
    flexDirection: 'column',
    gap: spacing.sm,
  },
  controlButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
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
  currentUserMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
  otherUserMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  statusBar: {
    position: 'absolute',
    bottom: 50,
    left: 15,
    right: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 10,
    padding: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
});
