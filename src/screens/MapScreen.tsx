import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BodyText, Button, Card } from '../components/ui';
import UnifiedMapView from '../components/UnifiedMapView';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { useActiveTripsWithLocation } from '../hooks/useActiveTripsWithLocation';
import { useAuth } from '../hooks/useAuth';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { usePassengerLocationsForDriver } from '../hooks/usePassengerLocationsForDriver';
import { useRealtimePassengerCount } from '../hooks/useRealtimePassengerCount';

export default function MapScreen() {
  const { user } = useAuth();
  const [isDrivingMode, setIsDrivingMode] = useState(false);
  
  // Get active trip for drivers
  const { activeTrips } = useActiveTripsWithLocation();
  const activeTrip = activeTrips?.find(trip => trip.driver.id === user?.profile?.id) || null;
  
  // Real-time passenger count management
  const {
    passengerCount: livePassengerCount,
    incrementCount: incrementPassengerCount,
    decrementCount: decrementPassengerCount,
    refreshCount: refreshPassengerCount,
    isLoading: loadingPassengerCount,
    error: passengerCountError,
  } = useRealtimePassengerCount({
    tripId: activeTrip?.id,
    enabled: !!activeTrip,
    onCountUpdate: (count: number) => {
      console.log(`🔄 MapScreen: Real-time passenger count updated: ${count}`);
    },
  });

  // Debug passenger count state
  console.log('🔍 MapScreen Passenger Count Debug:', {
    livePassengerCount,
    loadingPassengerCount,
    passengerCountError,
    activeTripId: activeTrip?.id,
    hasActiveTrip: !!activeTrip
  });
  
  // Passenger locations for drivers
  const {
    passengerLocations,
  } = usePassengerLocationsForDriver();
  
  // Location tracking
  const {
    isTracking,
    isVisible,
  } = useLiveLocation({
    enabled: true, // ✅ Auto-start location tracking
    updateInterval: 5000,
    distanceInterval: 5,
    isVisible: true
  });

  // Check if user is a driver with an active trip
  const isDriverWithActiveTrip = user?.profile?.role === 'driver' && activeTrip;

  // Debug logging
  console.log('🔍 MapScreen Debug:', {
    userRole: user?.profile?.role,
    hasActiveTrip: !!activeTrip,
    activeTripId: activeTrip?.id,
    isDriverWithActiveTrip,
    isDrivingMode,
    livePassengerCount,
    vehicleCapacity: activeTrip?.vehicle?.capacity
  });

  const renderDrivingModeInterface = () => {
    if (!isDriverWithActiveTrip || !isDrivingMode) {
      console.log('🚫 Driving mode interface not shown:', {
        isDriverWithActiveTrip,
        isDrivingMode
      });
      return null;
    }

    console.log('✅ Showing driving mode interface with passenger count:', livePassengerCount);

    return (
      <View style={styles.drivingModeCard}>
        <Card style={styles.drivingModeCardContent} padding="medium">
          {/* Header with Route Info */}
          <View style={styles.drivingModeHeader}>
            <View style={styles.routeInfo}>
              <Ionicons name="car" size={24} color={colors.primary} />
              <View style={styles.routeDetails}>
                <BodyText style={styles.routeTitle}>
                  {activeTrip.vehicle?.plate_number || 'N/A'} • {activeTrip.route?.route_code || 'N/A'}
                </BodyText>
                <BodyText style={styles.routeSubtitle}>
                  {activeTrip.route?.full_route_name || 'Route'}
                </BodyText>
              </View>
            </View>
            <Button
              title="Exit"
              onPress={() => setIsDrivingMode(false)}
              variant="secondary"
              style={styles.exitButton}
            />
          </View>

          {/* Passenger Count Section */}
          <View style={styles.passengerCountSection}>
            <View style={styles.passengerCountHeader}>
              <Ionicons name="people" size={20} color={colors.primary} />
              <BodyText style={styles.passengerCountTitle}>Passenger Count</BodyText>
            </View>
            
            <View style={styles.passengerCountControls}>
              <Button
                title="-"
                onPress={async () => {
                  console.log('🔽 Minus button pressed, current count:', livePassengerCount);
                  const success = await decrementPassengerCount();
                  if (success) {
                    console.log('✅ Minus operation successful, refreshing count...');
                    setTimeout(() => refreshPassengerCount(), 100); // Small delay to ensure DB update
                  }
                }}
                variant="secondary"
                style={styles.countButton}
                disabled={livePassengerCount <= 0}
              />
              
              <View style={styles.passengerCountDisplay}>
                <BodyText style={styles.passengerCountNumber}>{livePassengerCount}</BodyText>
                <BodyText style={styles.passengerCountLabel}>
                  / {activeTrip.vehicle?.capacity || 'N/A'}
                </BodyText>
              </View>
              
              <Button
                title="+"
                onPress={async () => {
                  console.log('🔼 Plus button pressed, current count:', livePassengerCount);
                  const success = await incrementPassengerCount();
                  if (success) {
                    console.log('✅ Plus operation successful, refreshing count...');
                    setTimeout(() => refreshPassengerCount(), 100); // Small delay to ensure DB update
                  }
                }}
                variant="secondary"
                style={styles.countButton}
                disabled={!activeTrip?.vehicle || livePassengerCount >= activeTrip.vehicle.capacity}
              />
            </View>
          </View>
        </Card>
      </View>
    );
  };

  const renderDriverControls = () => {
    if (!isDriverWithActiveTrip) {
      console.log('🚫 Driver controls not shown - not a driver with active trip');
      return null;
    }

    console.log('✅ Showing driver controls for active trip:', activeTrip?.id);

    return (
      <View style={styles.driverControls}>
        <Card style={styles.driverControlCard} padding="medium">
          <View style={styles.driverControlContent}>
            <View style={styles.driverInfo}>
              <Ionicons name="car" size={24} color={colors.primary} />
              <View style={styles.driverInfoText}>
                <BodyText style={styles.driverInfoTitle}>
                  {activeTrip.vehicle?.plate_number || 'N/A'} • {activeTrip.route?.route_code || 'N/A'}
                </BodyText>
                <BodyText style={styles.driverInfoSubtitle}>
                  {livePassengerCount}/{activeTrip.vehicle?.capacity || 'N/A'} passengers
                </BodyText>
                <BodyText style={styles.debugText}>
                  Debug: Driving Mode = {isDrivingMode ? 'ON' : 'OFF'}
                </BodyText>
              </View>
            </View>
            
            <Button
              title={isDrivingMode ? "Exit Driving Mode" : "Enter Driving Mode"}
              onPress={() => {
                console.log('🔄 Toggling driving mode from', isDrivingMode, 'to', !isDrivingMode);
                setIsDrivingMode(!isDrivingMode);
              }}
              variant={isDrivingMode ? "secondary" : "primary"}
              style={styles.drivingModeButton}
            />
          </View>
        </Card>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Main Map */}
      <UnifiedMapView />
      
      {/* Driver Controls */}
      {renderDriverControls()}
      
      {/* Driving Mode Interface */}
      {renderDrivingModeInterface()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // Driver Controls
  driverControls: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 1000,
  },
  driverControlCard: {
    backgroundColor: colors.white,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderRadius: borderRadius.lg,
  },
  driverControlContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  driverInfoText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  driverInfoTitle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  driverInfoSubtitle: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  debugText: {
    fontSize: typography.fontSize.xs,
    color: colors.gray400,
    marginTop: spacing.xs,
  },
  drivingModeButton: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
  },
  // Driving Mode Card - Bottom Anchored
  drivingModeCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    zIndex: 1000,
  },
  drivingModeCardContent: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.gray100,
  },
  drivingModeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  routeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  routeDetails: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  routeTitle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  routeSubtitle: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  exitButton: {
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minWidth: 60,
  },
  passengerCountSection: {
    alignItems: 'center',
  },
  passengerCountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  passengerCountTitle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginLeft: spacing.xs,
  },
  passengerCountControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  countButton: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.full,
    backgroundColor: colors.gray100,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  passengerCountDisplay: {
    alignItems: 'center',
    minWidth: 80,
  },
  passengerCountNumber: {
    fontSize: typography.fontSize.xxxl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    lineHeight: typography.fontSize.xxxl * 1.2,
  },
  passengerCountLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});
