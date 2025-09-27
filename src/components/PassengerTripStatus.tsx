import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Animated,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { useTripMonitoring } from '../hooks/useTripMonitoring';
import { BodyText, Card, Title1 } from './ui';

interface PassengerTripStatusProps {
  tripId: string;
  onClose?: () => void;
  onViewDetails?: () => void;
}

export default function PassengerTripStatus({
  tripId,
  onClose,
  onViewDetails
}: PassengerTripStatusProps) {
  const [eta, setETA] = useState<string>('Calculating...');
  const [speed, setSpeed] = useState<number>(0);
  const [passengerCount, setPassengerCount] = useState<number>(0);
  const [tripStatus, setTripStatus] = useState<string>('active');
  
  const pulseAnim = useState(new Animated.Value(1))[0];

  const {
    tripData,
    loading,
    error,
    getTripProgress,
    getCapacityStatus,
    getSpeedStatus
  } = useTripMonitoring({
    tripId,
    onETAUpdate: setETA,
    onSpeedUpdate: setSpeed,
    onPassengerCountUpdate: setPassengerCount,
    onTripStatusUpdate: setTripStatus,
    onError: (error) => console.error('Trip monitoring error:', error)
  });

  // Pulse animation for active trips
  useEffect(() => {
    if (tripStatus === 'active') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();

      return () => pulse.stop();
    }
  }, [tripStatus, pulseAnim]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return colors.primary;
      case 'completed':
        return colors.success;
      case 'cancelled':
        return colors.error;
      default:
        return colors.gray500;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return 'bus';
      case 'completed':
        return 'checkmark-circle';
      case 'cancelled':
        return 'close-circle';
      default:
        return 'help-circle';
    }
  };

  const getCapacityColor = (status: string) => {
    switch (status) {
      case 'available':
        return colors.success;
      case 'filling':
        return colors.warning;
      case 'full':
        return colors.error;
      default:
        return colors.gray500;
    }
  };

  const getSpeedColor = (status: string) => {
    switch (status) {
      case 'stopped':
        return colors.gray500;
      case 'slow':
        return colors.warning;
      case 'normal':
        return colors.success;
      case 'fast':
        return colors.error;
      default:
        return colors.gray500;
    }
  };

  const formatTime = (timeString: string) => {
    try {
      const time = new Date(timeString);
      return time.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return timeString;
    }
  };

  if (loading && !tripData) {
    return (
      <Card style={styles.container} padding="medium">
        <View style={styles.loadingContainer}>
          <BodyText>Loading trip information...</BodyText>
        </View>
      </Card>
    );
  }

  if (error || !tripData) {
    return (
      <Card style={styles.container} padding="medium">
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={24} color={colors.error} />
          <BodyText style={styles.errorText}>
            {error || 'Trip information not available'}
          </BodyText>
        </View>
      </Card>
    );
  }

  const progress = getTripProgress();
  const capacityStatus = getCapacityStatus();
  const speedStatus = getSpeedStatus();

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: pulseAnim }] }]}>
      <Card style={styles.card} padding="medium">
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.tripInfo}>
            <Title1 style={styles.routeName}>{tripData.route.full_route_name}</Title1>
            <BodyText style={styles.routeCode}>{tripData.route.route_code}</BodyText>
          </View>
          
          <View style={styles.headerActions}>
            {onViewDetails && (
              <TouchableOpacity onPress={onViewDetails} style={styles.actionButton}>
                <Ionicons name="information-circle" size={20} color={colors.primary} />
              </TouchableOpacity>
            )}
            {onClose && (
              <TouchableOpacity onPress={onClose} style={styles.actionButton}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Status Badge */}
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(tripStatus) + '20' }]}>
          <Ionicons 
            name={getStatusIcon(tripStatus)} 
            size={16} 
            color={getStatusColor(tripStatus)} 
          />
          <BodyText style={[styles.statusText, { color: getStatusColor(tripStatus) }]}>
            {tripStatus.charAt(0).toUpperCase() + tripStatus.slice(1)}
          </BodyText>
        </View>

        {/* Trip Progress */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <BodyText style={styles.progressLabel}>Trip Progress</BodyText>
            <BodyText style={styles.progressPercentage}>{progress}%</BodyText>
          </View>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${progress}%`,
                  backgroundColor: getStatusColor(tripStatus)
                }
              ]} 
            />
          </View>
        </View>

        {/* Real-time Information */}
        <View style={styles.infoGrid}>
          {/* ETA */}
          <View style={styles.infoItem}>
            <Ionicons name="time" size={20} color={colors.primary} />
            <View style={styles.infoContent}>
              <BodyText style={styles.infoLabel}>ETA</BodyText>
              <BodyText style={styles.infoValue}>{formatTime(eta)}</BodyText>
            </View>
          </View>

          {/* Speed */}
          <View style={styles.infoItem}>
            <Ionicons name="speedometer" size={20} color={getSpeedColor(speedStatus)} />
            <View style={styles.infoContent}>
              <BodyText style={styles.infoLabel}>Speed</BodyText>
              <BodyText style={[styles.infoValue, { color: getSpeedColor(speedStatus) }]}>
                {speed} km/h
              </BodyText>
            </View>
          </View>

          {/* Passenger Count */}
          <View style={styles.infoItem}>
            <Ionicons name="people" size={20} color={getCapacityColor(capacityStatus)} />
            <View style={styles.infoContent}>
              <BodyText style={styles.infoLabel}>Passengers</BodyText>
              <BodyText style={[styles.infoValue, { color: getCapacityColor(capacityStatus) }]}>
                {passengerCount} / {tripData.vehicle.capacity}
              </BodyText>
            </View>
          </View>

          {/* Vehicle */}
          <View style={styles.infoItem}>
            <Ionicons name="car" size={20} color={colors.textSecondary} />
            <View style={styles.infoContent}>
              <BodyText style={styles.infoLabel}>Vehicle</BodyText>
              <BodyText style={styles.infoValue}>{tripData.vehicle.plate_number}</BodyText>
            </View>
          </View>
        </View>

        {/* Driver Information */}
        <View style={styles.driverSection}>
          <View style={styles.driverInfo}>
            <Ionicons name="person" size={16} color={colors.textSecondary} />
            <BodyText style={styles.driverText}>
              Driver: {tripData.driver.full_name}
            </BodyText>
          </View>
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    zIndex: 1000,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  errorText: {
    marginLeft: spacing.sm,
    color: colors.error,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  tripInfo: {
    flex: 1,
  },
  routeName: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  routeCode: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    padding: spacing.xs,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  statusText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    marginLeft: spacing.xs,
  },
  progressSection: {
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  progressLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  progressPercentage: {
    fontSize: typography.fontSize.sm,
    color: colors.primary,
    fontWeight: typography.fontWeight.bold,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.gray200,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: borderRadius.sm,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: '45%',
  },
  infoContent: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  infoLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  infoValue: {
    fontSize: typography.fontSize.sm,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.bold,
  },
  driverSection: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
  },
});
