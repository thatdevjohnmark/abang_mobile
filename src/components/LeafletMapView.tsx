import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { TripWithLocation, useActiveTripsWithLocation } from '../hooks/useActiveTripsWithLocation';
import { useAuth } from '../hooks/useAuth';
import { useLiveLocation } from '../hooks/useLiveLocation';
import DriverLocationMarker from './DriverLocationMarker';

interface LeafletMapViewProps {
  onTripSelect?: (trip: TripWithLocation) => void;
  showUserLocation?: boolean;
  showTrips?: boolean;
  style?: any;
}

export const LeafletMapView: React.FC<LeafletMapViewProps> = ({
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

  const [mapRegion, setMapRegion] = useState<Region>({
    latitude: 14.5995, // Philippines coordinates (Manila)
    longitude: 120.9842,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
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

  const handleTripSelect = (trip: TripWithLocation) => {
    if (onTripSelect) {
      onTripSelect(trip);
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
        onRegionChangeComplete={setMapRegion}
      >
        {/* Active trip markers - Using custom markers */}
        {activeTrips.map((trip) => (
          <Marker
            key={`trip-${trip.id}`}
            coordinate={{
              latitude: trip.current_location!.latitude,
              longitude: trip.current_location!.longitude,
            }}
            title={`Trip: ${trip.route?.full_route_name || 'Active Trip'}`}
            description={`Driver: ${trip.driver.full_name} • ${trip.vehicle?.plate_number || 'N/A'} • ${trip.onboard_passengers}/${trip.vehicle?.capacity || 'N/A'} passengers`}
            onPress={() => handleTripSelect(trip)}
          >
            <DriverLocationMarker size={40} />
          </Marker>
        ))}

        {/* Current user's location marker (only when visible and not admin/operator) */}
        {currentLocation && isVisible && user?.profile?.role !== 'admin' && user?.profile?.role !== 'operator' && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
            }}
            title="Your Location"
            description={`${isTracking ? 'Sharing location' : 'Location available'} • Accuracy: ${currentLocation.accuracy?.toFixed(0) || 'N/A'}m`}
            pinColor="#FF3B30" // Red when visible
          />
        )}
      </MapView>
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
});

export default LeafletMapView;