import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { colors, spacing, typography } from '../config/theme';

const { width } = Dimensions.get('window');

interface TripOption {
  id: string;
  driverName: string;
  vehicleType: string;
  plateNumber: string;
  estimatedTime: string;
  estimatedFare: string;
  rating: number;
  distance: string;
  driverLocation: {
    latitude: number;
    longitude: number;
  };
}

interface PassengerTripModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectTrip: (trip: TripOption) => void;
  nearbyDrivers: any[];
}

export default function PassengerTripModal({
  visible,
  onClose,
  onSelectTrip,
  nearbyDrivers
}: PassengerTripModalProps) {
  const [selectedTrip, setSelectedTrip] = useState<TripOption | null>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleSelectTrip = (trip: TripOption) => {
    setSelectedTrip(trip);
    onSelectTrip(trip);
  };

  const renderTripOption = (driver: any, index: number) => {
    const trip: TripOption = {
      id: driver.user_id,
      driverName: driver.user?.full_name || 'Driver',
      vehicleType: 'Sedan', // This would come from vehicle data
      plateNumber: 'ABC-123', // This would come from vehicle data
      estimatedTime: `${Math.floor(Math.random() * 10) + 3} min`,
      estimatedFare: `₱${Math.floor(Math.random() * 100) + 50}`,
      rating: 4.5 + Math.random() * 0.5,
      distance: `${(Math.random() * 2 + 0.5).toFixed(1)} km`,
      driverLocation: {
        latitude: driver.latitude,
        longitude: driver.longitude,
      },
    };

    return (
      <TouchableOpacity
        key={trip.id}
        style={[
          styles.tripOption,
          selectedTrip?.id === trip.id && styles.selectedTripOption
        ]}
        onPress={() => handleSelectTrip(trip)}
      >
        <View style={styles.tripHeader}>
          <View style={styles.driverInfo}>
            <View style={styles.driverAvatar}>
              <Ionicons name="person" size={20} color={colors.primary} />
            </View>
            <View style={styles.driverDetails}>
              <Text style={styles.driverName}>{trip.driverName}</Text>
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={14} color={colors.warning} />
                <Text style={styles.rating}>{trip.rating.toFixed(1)}</Text>
              </View>
            </View>
          </View>
          <View style={styles.tripMeta}>
            <Text style={styles.estimatedTime}>{trip.estimatedTime}</Text>
            <Text style={styles.distance}>{trip.distance}</Text>
          </View>
        </View>

        <View style={styles.tripDetails}>
          <View style={styles.vehicleInfo}>
            <Ionicons name="car" size={16} color={colors.textSecondary} />
            <Text style={styles.vehicleText}>{trip.vehicleType} • {trip.plateNumber}</Text>
          </View>
          <Text style={styles.fare}>{trip.estimatedFare}</Text>
        </View>

        {selectedTrip?.id === trip.id && (
          <View style={styles.selectedIndicator}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={styles.selectedText}>Selected</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={true}
      onRequestClose={onClose}
    >
      <Animated.View 
        style={[
          styles.overlay,
          { opacity: fadeAnim }
        ]}
      >
        <TouchableOpacity 
          style={styles.backdrop} 
          activeOpacity={1} 
          onPress={onClose}
        />
        
        <Animated.View 
          style={[
            styles.modalContainer,
            {
              transform: [
                {
                  translateY: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [400, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <View style={styles.handle} />
            <Text style={styles.modalTitle}>Choose Your Ride</Text>
            <Text style={styles.modalSubtitle}>
              {nearbyDrivers?.length || 0} driver{(nearbyDrivers?.length || 0) !== 1 ? 's' : ''} available nearby
            </Text>
          </View>

          <ScrollView 
            style={styles.tripList}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.tripListContent}
          >
            {(nearbyDrivers?.length || 0) === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="car-outline" size={64} color={colors.gray4} />
                <Text style={styles.emptyTitle}>No drivers available</Text>
                <Text style={styles.emptySubtitle}>
                  Try again in a few minutes or check back later
                </Text>
              </View>
            ) : (
              (nearbyDrivers || []).map((driver, index) => renderTripOption(driver, index))
            )}
          </ScrollView>

          {selectedTrip && (
            <View style={styles.confirmButton}>
              <TouchableOpacity 
                style={styles.confirmButtonInner}
                onPress={() => {
                  onSelectTrip(selectedTrip);
                  onClose();
                }}
              >
                <Text style={styles.confirmButtonText}>Confirm Ride</Text>
                <Ionicons name="arrow-forward" size={20} color="white" />
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  modalContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.gray2,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.gray3,
    borderRadius: 2,
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: typography.fontSize.title2,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  modalSubtitle: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
  },
  tripList: {
    flex: 1,
  },
  tripListContent: {
    padding: spacing.lg,
  },
  tripOption: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedTripOption: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '10',
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rating: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  tripMeta: {
    alignItems: 'flex-end',
  },
  estimatedTime: {
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  distance: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
  },
  tripDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  vehicleText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
  },
  fare: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.bold,
    color: colors.success,
  },
  selectedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray2,
  },
  selectedText: {
    fontSize: typography.fontSize.caption1,
    color: colors.success,
    fontWeight: typography.fontWeight.medium,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyTitle: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  confirmButton: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.gray2,
  },
  confirmButtonInner: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  confirmButtonText: {
    color: 'white',
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.semibold,
  },
});
