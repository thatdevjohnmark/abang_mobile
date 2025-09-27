import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../api/supabase';
import ReactNativeMapView from '../components/ReactNativeMapView';
import { colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';

interface BoardedTrip {
  id: string;
  driver: {
    full_name: string;
    phone?: string;
  };
  vehicle: {
    plate_number: string;
    body_number?: string;
  };
  route: {
    full_route_name: string;
    origin: string;
    destination: string;
  };
  onboard_passengers: number;
  status: string;
  started_at: string;
  passenger_trip_id: string;
}

interface PassengerBoardedScreenProps {
  tripId: string;
  onTripFinished: () => void;
}

export default function PassengerBoardedScreen({ tripId, onTripFinished }: PassengerBoardedScreenProps) {
  const { user } = useAuth();
  const [trip, setTrip] = useState<BoardedTrip | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTripDetails();
  }, [tripId]);

  const loadTripDetails = async () => {
    try {
      // Get trip details with passenger trip info
      const { data, error } = await supabase
        .from('trips')
        .select(`
          id,
          onboard_passengers,
          status,
          started_at,
          driver:users!trips_driver_id_fkey(full_name, phone),
          vehicle:vehicles(plate_number, body_number),
          route:routes(full_route_name, origin, destination)
        `)
        .eq('id', tripId)
        .single();

      if (error) throw error;

      // Get passenger trip record
      const { data: passengerTrip, error: passengerError } = await supabase
        .from('passenger_trips')
        .select('id')
        .eq('trip_id', tripId)
        .eq('passenger_id', user?.id)
        .eq('status', 'onboard')
        .single();

      if (passengerError) throw passengerError;

      setTrip({
        ...data,
        passenger_trip_id: passengerTrip.id
      });

    } catch (error) {
      console.error('Error loading trip details:', error);
      Alert.alert('Error', 'Failed to load trip details');
    } finally {
      setLoading(false);
    }
  };

  const handleFinishTrip = async () => {
    Alert.alert(
      'Finish Trip',
      'Are you sure you want to finish this trip?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Finish Trip',
          onPress: async () => {
            try {
              // Update passenger_trip record to completed
              const { error: passengerError } = await supabase
                .from('passenger_trips')
                .update({
                  status: 'completed',
                  alighted_at: new Date().toISOString()
                })
                .eq('id', trip?.passenger_trip_id);

              if (passengerError) throw passengerError;

              // Update trip passenger count
              if (trip) {
                const { error: tripError } = await supabase
                  .from('trips')
                  .update({ 
                    onboard_passengers: trip.onboard_passengers - 1,
                    updated_at: new Date().toISOString()
                  })
                  .eq('id', tripId);

                if (tripError) {
                  console.error('Error updating trip passenger count:', tripError);
                }
              }

              Alert.alert(
                'Trip Completed!',
                'Thank you for using our service. Your trip history has been updated.',
                [{ text: 'OK', onPress: onTripFinished }]
              );

            } catch (error) {
              console.error('Error finishing trip:', error);
              Alert.alert('Error', 'Failed to finish trip. Please try again.');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading trip details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!trip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Trip not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.greetingContainer}>
            <Text style={styles.greeting}>On Trip</Text>
            <Text style={styles.subGreeting}>{trip.route.full_route_name}</Text>
          </View>
          <TouchableOpacity style={styles.profileButton}>
            <Ionicons name="person-circle" size={32} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <ReactNativeMapView
          style={styles.map}
          showUserLocation={true}
          showTrips={true}
        />
      </View>

      {/* Trip Details Card */}
      <View style={styles.tripDetailsCard}>
        <View style={styles.tripInfo}>
          <View style={styles.tripInfoRow}>
            <Ionicons name="person" size={20} color={colors.primary} />
            <Text style={styles.tripInfoLabel}>Driver</Text>
            <Text style={styles.tripInfoValue}>{trip.driver.full_name}</Text>
          </View>

          <View style={styles.tripInfoRow}>
            <Ionicons name="car" size={20} color={colors.primary} />
            <Text style={styles.tripInfoLabel}>Vehicle</Text>
            <Text style={styles.tripInfoValue}>
              {trip.vehicle.plate_number}
              {trip.vehicle.body_number && ` • ${trip.vehicle.body_number}`}
            </Text>
          </View>

          <View style={styles.tripInfoRow}>
            <Ionicons name="people" size={20} color={colors.primary} />
            <Text style={styles.tripInfoLabel}>Passengers</Text>
            <Text style={styles.tripInfoValue}>{trip.onboard_passengers}</Text>
          </View>

          <View style={styles.tripInfoRow}>
            <Ionicons name="location" size={20} color={colors.primary} />
            <Text style={styles.tripInfoLabel}>Route</Text>
            <Text style={styles.tripInfoValue}>
              {trip.route.origin} → {trip.route.destination}
            </Text>
          </View>
        </View>

        {/* Finish Trip Button */}
        <TouchableOpacity
          style={styles.finishButton}
          onPress={handleFinishTrip}
        >
          <Ionicons name="checkmark-circle" size={24} color="white" />
          <Text style={styles.finishButtonText}>Finish Trip</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: typography.fontSize.body,
    color: colors.error,
  },
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray2,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: typography.fontSize.title2,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
  },
  subGreeting: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  profileButton: {
    padding: spacing.sm,
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  tripDetailsCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.gray2,
  },
  tripInfo: {
    marginBottom: spacing.lg,
  },
  tripInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  tripInfoLabel: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    minWidth: 80,
  },
  tripInfoValue: {
    fontSize: typography.fontSize.body,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
    flex: 1,
  },
  finishButton: {
    backgroundColor: colors.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: 12,
  },
  finishButtonText: {
    color: 'white',
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.semibold,
  },
});
