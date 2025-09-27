import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { BodyText, Button, Heading2 } from '../components/ui';
import { colors, spacing, typography } from '../config/theme';

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface RouteMapCreatorProps {
  onRouteCreated: (routeData: {
    origin: string;
    destination: string;
    suffix?: string;
    distance_km: number;
    coordinates: Coordinate[];
  }) => void;
  onCancel: () => void;
}

export default function RouteMapCreator({ onRouteCreated, onCancel }: RouteMapCreatorProps) {
  const [origin, setOrigin] = useState<Coordinate | null>(null);
  const [destination, setDestination] = useState<Coordinate | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinate[]>([]);
  const [distance, setDistance] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [originName, setOriginName] = useState('');
  const [destinationName, setDestinationName] = useState('');
  const [suffix, setSuffix] = useState('');

  // Default region (Philippines - Nueva Ecija area)
  const defaultRegion = {
    latitude: 15.4869,
    longitude: 120.9686,
    latitudeDelta: 0.5,
    longitudeDelta: 0.5,
  };

  const handleMapPress = (event: any) => {
    const coordinate = event.nativeEvent.coordinate;
    
    if (!origin) {
      setOrigin(coordinate);
      reverseGeocode(coordinate, setOriginName);
    } else if (!destination) {
      setDestination(coordinate);
      reverseGeocode(coordinate, setDestinationName);
      // Calculate route when both points are set
      calculateRoute(origin, coordinate);
    } else {
      // Reset if both points are already set
      setOrigin(coordinate);
      setDestination(null);
      setRouteCoordinates([]);
      setDistance(0);
      setOriginName('');
      setDestinationName('');
      reverseGeocode(coordinate, setOriginName);
    }
  };

  const reverseGeocode = async (coordinate: Coordinate, setName: (name: string) => void) => {
    try {
      const apiKey = process.env.EXPO_PUBLIC_OPENROUTE_API_KEY;
      
      if (!apiKey) {
        // Fallback to mock geocoding if no API key
        console.log('No OpenRoute API key found, using mock geocoding');
        await mockReverseGeocode(coordinate, setName);
        return;
      }

      const response = await fetch(
        `https://api.openrouteservice.org/geocode/reverse?api_key=${apiKey}&point.lon=${coordinate.longitude}&point.lat=${coordinate.latitude}&size=1`
      );
      
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const properties = feature.properties;
        
        // Extract location name from OpenRouteService response
        let locationName = '';
        
        if (properties.locality) {
          locationName = properties.locality;
        } else if (properties.county) {
          locationName = properties.county;
        } else if (properties.region) {
          locationName = properties.region;
        } else if (properties.label) {
          locationName = properties.label.split(',')[0]; // Get first part before comma
        } else {
          locationName = 'Unknown Location';
        }
        
        setName(locationName);
      } else {
        // Fallback to mock if no results
        await mockReverseGeocode(coordinate, setName);
      }
    } catch (error) {
      console.error('OpenRoute geocoding error:', error);
      // Fallback to mock geocoding
      await mockReverseGeocode(coordinate, setName);
    }
  };

  // Fallback mock geocoding function
  const mockReverseGeocode = async (coordinate: Coordinate, setName: (name: string) => void) => {
    try {
      // Mock geocoding - simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock location names based on coordinates (Philippines area)
      const mockLocations = [
        'San Jose City',
        'Cabanatuan',
        'Munoz',
        'Talavera',
        'Pantabangan',
        'Palayan City',
        'Gapan',
        'Santa Rosa',
        'Jaen',
        'Zaragoza'
      ];
      
      // Generate a mock location name based on coordinates
      const index = Math.abs(Math.floor(coordinate.latitude * 10)) % mockLocations.length;
      const mockLocation = mockLocations[index];
      
      setName(mockLocation);
    } catch (error) {
      console.error('Mock geocoding error:', error);
      setName('Unknown Location');
    }
  };

  const calculateRoute = async (start: Coordinate, end: Coordinate) => {
    setLoading(true);
    try {
      const apiKey = process.env.EXPO_PUBLIC_OPENROUTE_API_KEY;
      
      if (!apiKey) {
        // Fallback to mock route calculation if no API key
        console.log('No OpenRoute API key found, using mock route calculation');
        await mockCalculateRoute(start, end);
        return;
      }

      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            coordinates: [
              [start.longitude, start.latitude],
              [end.longitude, end.latitude]
            ],
            format: 'geojson',
            options: {
              avoid_features: ['highways'], // Avoid highways for more realistic routes
            }
          })
        }
      );
      
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const properties = feature.properties;
        
        // Extract distance and duration
        const distanceInMeters = properties.summary.distance;
        const distanceInKm = distanceInMeters / 1000;
        setDistance(distanceInKm);
        
        // Extract coordinates from GeoJSON LineString
        const coordinates = feature.geometry.coordinates;
        const points = coordinates.map((coord: [number, number]) => ({
          latitude: coord[1], // GeoJSON uses [longitude, latitude]
          longitude: coord[0]
        }));
        
        setRouteCoordinates(points);
      } else {
        // Fallback to mock if no results
        await mockCalculateRoute(start, end);
      }
    } catch (error) {
      console.error('OpenRoute directions error:', error);
      // Fallback to mock route calculation
      await mockCalculateRoute(start, end);
    } finally {
      setLoading(false);
    }
  };

  // Fallback mock route calculation function
  const mockCalculateRoute = async (start: Coordinate, end: Coordinate) => {
    try {
      // Mock route calculation - simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Calculate distance using Haversine formula (great circle distance)
      const distanceInKm = calculateDistance(start, end);
      setDistance(distanceInKm);
      
      // Generate mock polyline coordinates (straight line with some curve)
      const points = generateMockPolyline(start, end);
      setRouteCoordinates(points);
    } catch (error) {
      console.error('Mock route calculation error:', error);
      Alert.alert('Error', 'Failed to calculate route distance');
    }
  };

  // Haversine formula to calculate distance between two points
  const calculateDistance = (start: Coordinate, end: Coordinate): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (end.latitude - start.latitude) * Math.PI / 180;
    const dLon = (end.longitude - start.longitude) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(start.latitude * Math.PI / 180) * Math.cos(end.latitude * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    // Add some realistic variation (roads are not straight lines)
    return distance * (1.2 + Math.random() * 0.3); // 20-50% longer than straight line
  };

  // Generate mock polyline coordinates
  const generateMockPolyline = (start: Coordinate, end: Coordinate): Coordinate[] => {
    const points: Coordinate[] = [];
    const numPoints = 10; // Number of intermediate points
    
    for (let i = 0; i <= numPoints; i++) {
      const ratio = i / numPoints;
      
      // Linear interpolation with some curve
      const lat = start.latitude + (end.latitude - start.latitude) * ratio;
      const lng = start.longitude + (end.longitude - start.longitude) * ratio;
      
      // Add some curve to make it look more like a road
      const curveOffset = Math.sin(ratio * Math.PI) * 0.01; // Small curve
      
      points.push({
        latitude: lat + curveOffset,
        longitude: lng + curveOffset * 0.5,
      });
    }
    
    return points;
  };


  const handleCreateRoute = () => {
    if (!origin || !destination || !originName || !destinationName) {
      Alert.alert('Error', 'Please select both origin and destination points on the map');
      return;
    }

    onRouteCreated({
      origin: originName,
      destination: destinationName,
      suffix: suffix.trim() || undefined,
      distance_km: distance,
      coordinates: routeCoordinates,
    });
  };

  const resetRoute = () => {
    setOrigin(null);
    setDestination(null);
    setRouteCoordinates([]);
    setDistance(0);
    setOriginName('');
    setDestinationName('');
    setSuffix('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Heading2 style={styles.title}>Create Route on Map</Heading2>
        <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.instructions}>
        <BodyText style={styles.instructionText}>
          {!origin ? 'Tap on the map to set ORIGIN point' : 
           !destination ? 'Tap on the map to set DESTINATION point' : 
           'Route calculated! You can reset to create a new route.'}
        </BodyText>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          initialRegion={defaultRegion}
          onPress={handleMapPress}
        >
          {origin && (
            <Marker
              coordinate={origin}
              title="Origin"
              description={originName}
              pinColor="green"
            />
          )}
          {destination && (
            <Marker
              coordinate={destination}
              title="Destination"
              description={destinationName}
              pinColor="red"
            />
          )}
          {routeCoordinates.length > 0 && (
            <Polyline
              coordinates={routeCoordinates}
              strokeColor={colors.primary}
              strokeWidth={4}
            />
          )}
        </MapView>
      </View>

      <View style={styles.routeInfo}>
        {originName && (
          <View style={styles.infoRow}>
            <BodyText style={styles.infoLabel}>Origin:</BodyText>
            <BodyText style={styles.infoValue}>{originName}</BodyText>
          </View>
        )}
        {destinationName && (
          <View style={styles.infoRow}>
            <BodyText style={styles.infoLabel}>Destination:</BodyText>
            <BodyText style={styles.infoValue}>{destinationName}</BodyText>
          </View>
        )}
        {distance > 0 && (
          <View style={styles.infoRow}>
            <BodyText style={styles.infoLabel}>Distance:</BodyText>
            <BodyText style={styles.infoValue}>{distance.toFixed(2)} km</BodyText>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <Button
          title="Reset"
          onPress={resetRoute}
          style={[styles.button, styles.resetButton]}
        />
        <Button
          title="Create Route"
          onPress={handleCreateRoute}
          style={[styles.button, styles.createButton]}
          disabled={!origin || !destination || loading}
          loading={loading}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray300,
  },
  title: {
    color: colors.textPrimary,
  },
  closeButton: {
    padding: spacing.xs,
  },
  instructions: {
    padding: spacing.md,
    backgroundColor: colors.primaryLight,
  },
  instructionText: {
    color: colors.textPrimary,
    textAlign: 'center',
    fontSize: typography.fontSize.sm,
  },
  mapContainer: {
    flex: 1,
    margin: spacing.md,
    borderRadius: 8,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  routeInfo: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray300,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  infoLabel: {
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
  },
  infoValue: {
    color: colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.md,
  },
  button: {
    flex: 1,
  },
  resetButton: {
    backgroundColor: colors.gray300,
  },
  createButton: {
    backgroundColor: colors.primary,
  },
});
