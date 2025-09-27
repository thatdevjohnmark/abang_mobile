import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import * as Location from 'expo-location';
import { Vehicle } from '../types';
import { MAP_CONFIG, VEHICLE_TYPES, VEHICLE_STATUS } from '../config/constants';
import { colors } from '../config/theme';
import VehicleMarker from './VehicleMarker';
import MapView, { Region, Marker } from 'react-native-maps';

interface CustomMapViewProps {
  vehicles: Vehicle[];
  onVehiclePress?: (vehicle: Vehicle) => void;
  showUserLocation?: boolean;
  initialRegion?: Region;
  style?: any;
}

export default function CustomMapView({
  vehicles,
  onVehiclePress,
  showUserLocation = true,
  initialRegion,
  style,
}: CustomMapViewProps) {
  const [region, setRegion] = useState<Region>(
    initialRegion || MAP_CONFIG.defaultRegion
  );
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (showUserLocation) {
      requestLocationPermission();
    }
  }, [showUserLocation]);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Location permission is required to show your current location.'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setUserLocation(location);
      
      // Update map region to user location
      setRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: MAP_CONFIG.zoomLevels.default,
        longitudeDelta: MAP_CONFIG.zoomLevels.default,
      });
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const handleVehiclePress = (vehicle: Vehicle) => {
    if (onVehiclePress) {
      onVehiclePress(vehicle);
    }
    
    // Center map on selected vehicle
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: vehicle.latitude,
        longitude: vehicle.longitude,
        latitudeDelta: MAP_CONFIG.zoomLevels.default,
        longitudeDelta: MAP_CONFIG.zoomLevels.default,
      });
    }
  };

  const fitToVehicles = () => {
    if (vehicles.length === 0 || !mapRef.current) return;

    const coordinates = vehicles.map(vehicle => ({
      latitude: vehicle.latitude,
      longitude: vehicle.longitude,
    }));

    mapRef.current.fitToCoordinates(coordinates, {
      edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
      animated: true,
    });
  };

  const getMarkerColor = (vehicle: Vehicle) => {
    const status = VEHICLE_STATUS[vehicle.status];
    return status.color;
  };

  return (
    <View style={[styles.container, style]}>
      <LeafletView
        style={styles.map}
        mapCenterPosition={{ lat: region.latitude, lng: region.longitude }}
        zoom={13}
        mapMarkers={[
          // User location marker
          ...(userLocation && showUserLocation ? [{
            id: 'user-location',
            position: { lat: userLocation.coords.latitude, lng: userLocation.coords.longitude },
            icon: '📍',
            size: [30, 30],
            popup: 'Your Location',
          }] : []),
          
          // Vehicle markers
          ...vehicles.map((vehicle) => ({
            id: `vehicle-${vehicle.id}`,
            position: { lat: vehicle.latitude, lng: vehicle.longitude },
            icon: '🚗',
            size: [30, 30],
            popup: `${vehicle.name}\n${vehicle.plate_number} • ${VEHICLE_STATUS[vehicle.status].label}`,
          }))
        ]}
        onMapReady={() => console.log('Leaflet map is ready')}
        onMarkerPress={(marker) => {
          const vehicle = vehicles.find(v => `vehicle-${v.id}` === marker.id);
          if (vehicle) {
            handleVehiclePress(vehicle);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
    shadowColor: colors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
