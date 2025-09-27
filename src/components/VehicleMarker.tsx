import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Vehicle } from '../types';
import { VEHICLE_TYPES, VEHICLE_STATUS } from '../config/constants';
import { colors, spacing, typography } from '../config/theme';

interface VehicleMarkerProps {
  vehicle: Vehicle;
  onPress?: () => void;
  size?: 'small' | 'medium' | 'large';
}

export default function VehicleMarker({ 
  vehicle, 
  onPress, 
  size = 'medium' 
}: VehicleMarkerProps) {
  const vehicleType = VEHICLE_TYPES[vehicle.type];
  const vehicleStatus = VEHICLE_STATUS[vehicle.status];
  
  const sizeStyles = {
    small: styles.small,
    medium: styles.medium,
    large: styles.large,
  };

  return (
    <View style={[styles.container, sizeStyles[size]]}>
      <View style={[styles.iconContainer, { backgroundColor: vehicleType.color }]}>
        <Text style={styles.icon}>{vehicleType.icon}</Text>
      </View>
      
      {size !== 'small' && (
        <View style={styles.infoContainer}>
          <Text style={styles.name} numberOfLines={1}>
            {vehicle.name}
          </Text>
          <Text style={styles.plate} numberOfLines={1}>
            {vehicle.plate_number}
          </Text>
          <View style={styles.statusContainer}>
            <Text style={styles.statusIcon}>{vehicleStatus.icon}</Text>
            <Text style={[styles.status, { color: vehicleStatus.color }]}>
              {vehicleStatus.label}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: spacing.sm,
    shadowColor: colors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 20,
  },
  infoContainer: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  name: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
  },
  plate: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusIcon: {
    fontSize: 10,
    marginRight: 4,
  },
  status: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.medium,
  },
  small: {
    padding: spacing.xs,
  },
  medium: {
    padding: spacing.sm,
  },
  large: {
    padding: spacing.md,
  },
});
