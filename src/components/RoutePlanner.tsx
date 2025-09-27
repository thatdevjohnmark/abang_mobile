import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    Alert,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { Coordinate, openRouteService, RouteResult } from '../services/openRouteService';
import { BodyText, Button, Card, Heading2 } from './ui';

interface RoutePlannerProps {
  onRouteCalculated: (route: RouteResult) => void;
  onCancel: () => void;
  userLocation?: Coordinate;
}

export default function RoutePlanner({ onRouteCalculated, onCancel, userLocation }: RoutePlannerProps) {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);

  const handleCalculateRoute = async () => {
    if (!destination.trim()) {
      Alert.alert('Error', 'Please enter a destination');
      return;
    }

    if (!useCurrentLocation && !origin.trim()) {
      Alert.alert('Error', 'Please enter an origin or use current location');
      return;
    }

    setLoading(true);

    try {
      let startCoordinate: Coordinate;
      let endCoordinate: Coordinate;

      // Get origin coordinates
      if (useCurrentLocation && userLocation) {
        startCoordinate = userLocation;
      } else {
        const originResults = await openRouteService.geocode(origin);
        if (originResults.length === 0) {
          Alert.alert('Error', 'Could not find the origin location');
          return;
        }
        startCoordinate = originResults[0].coordinates;
      }

      // Get destination coordinates
      const destinationResults = await openRouteService.geocode(destination);
      if (destinationResults.length === 0) {
        Alert.alert('Error', 'Could not find the destination location');
        return;
      }
      endCoordinate = destinationResults[0].coordinates;

      // Calculate route
      const route = await openRouteService.getDirections(startCoordinate, endCoordinate);
      onRouteCalculated(route);

      Alert.alert(
        'Route Calculated',
        `Distance: ${(route.distance / 1000).toFixed(2)} km\nDuration: ${Math.round(route.duration / 60)} minutes`,
        [{ text: 'OK' }]
      );

    } catch (error) {
      console.error('Route calculation error:', error);
      Alert.alert('Error', 'Failed to calculate route. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card style={styles.container} padding="medium">
      <View style={styles.header}>
        <Heading2>Plan Route</Heading2>
        <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        {/* Origin */}
        <View style={styles.inputGroup}>
          <BodyText style={styles.label}>From:</BodyText>
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, useCurrentLocation && styles.disabledInput]}
              placeholder="Enter origin address"
              value={origin}
              onChangeText={setOrigin}
              editable={!useCurrentLocation}
              placeholderTextColor={colors.textSecondary}
            />
            <TouchableOpacity
              style={[styles.currentLocationButton, useCurrentLocation && styles.activeButton]}
              onPress={() => setUseCurrentLocation(!useCurrentLocation)}
            >
              <Ionicons 
                name="location" 
                size={16} 
                color={useCurrentLocation ? colors.white : colors.primary} 
              />
            </TouchableOpacity>
          </View>
          {useCurrentLocation && (
            <BodyText style={styles.currentLocationText}>
              Using current location
            </BodyText>
          )}
        </View>

        {/* Destination */}
        <View style={styles.inputGroup}>
          <BodyText style={styles.label}>To:</BodyText>
          <TextInput
            style={styles.input}
            placeholder="Enter destination address"
            value={destination}
            onChangeText={setDestination}
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        {/* Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            title="Cancel"
            onPress={onCancel}
            variant="secondary"
            style={styles.button}
          />
          <Button
            title={loading ? "Calculating..." : "Calculate Route"}
            onPress={handleCalculateRoute}
            disabled={loading}
            style={styles.button}
          />
        </View>

        {/* API Status */}
        <View style={styles.statusContainer}>
          <Ionicons 
            name={openRouteService.hasApiKey() ? "checkmark-circle" : "warning"} 
            size={16} 
            color={openRouteService.hasApiKey() ? colors.success : colors.warning} 
          />
          <BodyText style={styles.statusText}>
            {openRouteService.hasApiKey() 
              ? "Using OpenRouteService API" 
              : "Using offline routing (less accurate)"
            }
          </BodyText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 100,
    left: spacing.md,
    right: spacing.md,
    zIndex: 1000,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  closeButton: {
    padding: spacing.xs,
  },
  form: {
    gap: spacing.md,
  },
  inputGroup: {
    gap: spacing.xs,
  },
  label: {
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
    backgroundColor: colors.white,
  },
  disabledInput: {
    backgroundColor: colors.gray100,
    color: colors.textSecondary,
  },
  currentLocationButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  activeButton: {
    backgroundColor: colors.primary,
  },
  currentLocationText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  statusText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
});
