import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, typography } from '../config/theme';
import { DriverTripInfo } from '../hooks/useDriverTripInfo';

interface DriverTripCalloutProps {
  tripInfo: DriverTripInfo | null;
  passengerLocation?: {
    latitude: number;
    longitude: number;
  };
  onTrackTrip?: () => void;
  onClose?: () => void;
}

export default function DriverTripCallout({ 
  tripInfo, 
  passengerLocation,
  onTrackTrip,
  onClose 
}: DriverTripCalloutProps) {
  // Show loading state if tripInfo is not available
  if (!tripInfo) {
    return (
      <View style={styles.calloutContainer}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.driverIcon}>
              <Ionicons name="person" size={16} color="white" />
            </View>
            <Text style={styles.driverName}>Driver</Text>
          </View>
          {onClose && (
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={16} color={colors.gray600} />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading trip details...</Text>
          <Text style={styles.loadingSubtext}>This driver may not have an active trip</Text>
        </View>
      </View>
    );
  }

  // Calculate ETA if passenger location is provided
  const calculateETA = (): number => {
    if (!passengerLocation) return 0;
    
    // Simple distance calculation (in a real app, you'd use more sophisticated routing)
    const distance = Math.sqrt(
      Math.pow(passengerLocation.latitude - 0, 2) + 
      Math.pow(passengerLocation.longitude - 0, 2)
    ) * 111000; // Rough conversion to meters
    
    const speedKmh = tripInfo.current_speed || 30;
    const speedMs = speedKmh * 1000 / 3600;
    
    if (speedMs === 0) return 0;
    
    const etaSeconds = distance / speedMs;
    return Math.ceil(etaSeconds / 60);
  };

  const eta = calculateETA();

  return (
    <View style={styles.calloutContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.driverIcon}>
            <Ionicons name="person" size={16} color="white" />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.driverName}>{tripInfo.driver_name}</Text>
            <Text style={styles.vehicleInfo}>
              {tripInfo.vehicle_plate_number} • {tripInfo.vehicle_body_number}
            </Text>
          </View>
        </View>
        {onClose && (
          <Ionicons 
            name="close" 
            size={20} 
            color={colors.gray500} 
            onPress={onClose}
            style={styles.closeButton}
          />
        )}
      </View>

      {/* Trip Details */}
      <View style={styles.detailsContainer}>
        {/* Speed */}
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}>
            <Ionicons name="speedometer" size={16} color={colors.primary} />
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Current Speed</Text>
            <Text style={styles.detailValue}>
              {tripInfo.current_speed || 0} km/h
            </Text>
          </View>
        </View>

        {/* Passenger Count */}
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}>
            <Ionicons name="people" size={16} color={colors.primary} />
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Passengers</Text>
            <Text style={styles.detailValue}>
              {tripInfo.passenger_count} / {tripInfo.vehicle_capacity}
            </Text>
          </View>
          <View style={styles.capacityBar}>
            <View 
              style={[
                styles.capacityFill, 
                { 
                  width: `${(tripInfo.passenger_count / tripInfo.vehicle_capacity) * 100}%` 
                }
              ]} 
            />
          </View>
        </View>

        {/* ETA */}
        {eta > 0 && (
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="time" size={16} color={colors.primary} />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>ETA to You</Text>
              <Text style={styles.detailValue}>
                {eta} min{eta !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        )}

        {/* Route Info */}
        {tripInfo.route_code && (
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="map" size={16} color={colors.primary} />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Route</Text>
              <Text style={styles.detailValue}>{tripInfo.route_code}</Text>
            </View>
          </View>
        )}
      </View>

      {/* Action Button */}
      {onTrackTrip && (
        <View style={styles.actionContainer}>
          <View style={styles.trackButton} onTouchEnd={onTrackTrip}>
            <Ionicons name="locate" size={16} color="white" />
            <Text style={styles.trackButtonText}>Track This Trip</Text>
          </View>
        </View>
      )}

      {/* Last Updated */}
      {tripInfo.last_location_update && (
        <Text style={styles.lastUpdated}>
          Updated: {new Date(tripInfo.last_location_update).toLocaleTimeString()}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  calloutContainer: {
    width: 280,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  driverIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  driverName: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  vehicleInfo: {
    fontSize: typography.fontSize.sm,
    color: colors.gray600,
  },
  closeButton: {
    padding: 4,
  },
  detailsContainer: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailIcon: {
    width: 24,
    alignItems: 'center',
    marginRight: 12,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.gray600,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  capacityBar: {
    width: 60,
    height: 4,
    backgroundColor: colors.gray200,
    borderRadius: 2,
    marginLeft: 8,
  },
  capacityFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  actionContainer: {
    marginTop: 8,
  },
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  trackButtonText: {
    color: 'white',
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    marginLeft: 8,
  },
  lastUpdated: {
    fontSize: typography.fontSize.xs,
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 8,
  },
  loadingContainer: {
    padding: 16,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: typography.fontSize.sm,
    color: colors.gray600,
    fontStyle: 'italic',
  },
  loadingSubtext: {
    fontSize: typography.fontSize.xs,
    color: colors.gray500,
    marginTop: 4,
    textAlign: 'center',
  },
});
