import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { colors } from '../config/theme';
import { TripWithLocation, useActiveTripsWithLocation } from '../hooks/useActiveTripsWithLocation';
import { useAuth } from '../hooks/useAuth';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { usePassengerTripCalculations } from '../hooks/usePassengerTripCalculations';
import PassengerLocationMarker from './PassengerLocationMarker';

interface ReactNativeMapViewProps {
  onTripSelect?: (trip: TripWithLocation) => void;
  showUserLocation?: boolean;
  showTrips?: boolean;
  style?: any;
}

const ReactNativeMapView: React.FC<ReactNativeMapViewProps> = ({
  onTripSelect,
  showUserLocation = true,
  showTrips = true,
  style,
}) => {
  const { user } = useAuth();
  const { currentLocation, isTracking, isVisible } = useLiveLocation({
    enabled: showUserLocation && user?.profile?.role !== 'admin' && user?.profile?.role !== 'operator',
  });
  const { activeTrips, isLoading, error } = useActiveTripsWithLocation({
    enabled: showTrips,
  });

  // Speed and ETA calculations for passengers
  const {
    formattedSpeed,
    formattedETA,
  } = usePassengerTripCalculations();


  // Default region - Nueva Ecija coordinates (San Jose City and Cabanatuan City area) for admin/operator
  const defaultRegion: Region = {
    latitude: 15.6346, // Midpoint between San Jose City (15.7833) and Cabanatuan City (15.4859)
    longitude: 120.9833, // Midpoint between San Jose City (121.0000) and Cabanatuan City (120.9665)
    latitudeDelta: 0.3, // Wider view to show both cities
    longitudeDelta: 0.3,
  };

  const [mapRegion, setMapRegion] = useState<Region>(defaultRegion);
  const [hasInitialized, setHasInitialized] = useState(false);

  // Update map region when current location changes (only once for initialization)
  useEffect(() => {
    if (currentLocation && !hasInitialized) {
      setMapRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      setHasInitialized(true);
    } else if (!currentLocation && !hasInitialized && (user?.profile?.role === 'admin' || user?.profile?.role === 'operator')) {
      // For admin/operator users who don't have location tracking, initialize with default region
      setMapRegion(defaultRegion);
      setHasInitialized(true);
    }
  }, [currentLocation, hasInitialized, user?.profile?.role]);

  const handleTripSelect = (trip: TripWithLocation) => {
    if (onTripSelect) {
      onTripSelect(trip);
    }
  };

  const handleMyLocationPress = () => {
    if (currentLocation) {
      // For users with location tracking, center on their location
      setMapRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    } else if (user?.profile?.role === 'admin' || user?.profile?.role === 'operator') {
      // For admin/operator users, center on default region (Nueva Ecija - San Jose City and Cabanatuan City area)
      setMapRegion(defaultRegion);
    }
  };


  return (
    <View style={[styles.container, style]}>
      <MapView
        style={styles.map}
        region={mapRegion}
        showsUserLocation={false} // We'll handle user location with custom markers
        showsMyLocationButton={false}
        showsCompass={true}
        showsScale={true}
        onRegionChangeComplete={(region) => {
          // Only update region if user manually moved the map (not programmatically)
          if (hasInitialized) {
            setMapRegion(region);
          }
        }}
        followsUserLocation={false}
        scrollEnabled={true}
        zoomEnabled={true}
        pitchEnabled={true}
        rotateEnabled={true}
      >
        {/* Active trip markers - Using custom markers */}
        {activeTrips && activeTrips.map((trip) => {
          return trip.current_location ? (
            <Marker
              key={`trip-${trip.id}`}
              coordinate={{
                latitude: trip.current_location.latitude,
                longitude: trip.current_location.longitude,
              }}
              title={trip.driver?.id === user?.id ? `Your Trip: ${trip.route?.full_route_name || 'Active Trip'}` : `Trip: ${trip.route?.full_route_name || 'Active Trip'}`}
              description={trip.driver?.id === user?.id ? 
                `You (${trip.driver.full_name}) • ${trip.vehicle?.plate_number || 'N/A'} • ${trip.onboard_passengers}/${trip.vehicle?.capacity || 'N/A'} passengers` :
                `Driver: ${trip.driver.full_name} • ${trip.vehicle?.plate_number || 'N/A'} • ${trip.onboard_passengers}/${trip.vehicle?.capacity || 'N/A'} passengers`
              }
              onPress={() => handleTripSelect(trip)}
            >
              <Image
                source={require('../../assets/images/marker/driver.png')}
                style={{ width: 40, height: 40 }}
                resizeMode="contain"
              />
            </Marker>
          ) : null;
        })}


        {/* Current user's location marker (only when visible, not admin/operator, and not on active trip) */}
        {currentLocation && isVisible && user?.profile?.role !== 'admin' && user?.profile?.role !== 'operator' && 
         !(user?.profile?.role === 'driver' && activeTrips?.some(trip => trip.driver?.id === user?.id)) && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
            }}
            title="Your Location"
            description={`${isTracking ? 'Sharing location' : 'Location available'} • Accuracy: ${currentLocation.accuracy?.toFixed(0) || 'N/A'}m`}
          >
            {user?.profile?.role === 'passenger' ? (
              <PassengerLocationMarker size={40} />
            ) : (
              <View style={{ width: 20, height: 20, backgroundColor: '#FF3B30', borderRadius: 10, borderWidth: 2, borderColor: 'white' }} />
            )}
          </Marker>
        )}
      </MapView>
      
      {/* My Location Button */}
      {currentLocation && (
        <TouchableOpacity
          style={styles.myLocationButton}
          onPress={handleMyLocationPress}
        >
          <Ionicons name="locate" size={24} color={colors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  myLocationButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: 'white',
    borderRadius: 25,
    width: 50,
    height: 50,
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
});

export default ReactNativeMapView;