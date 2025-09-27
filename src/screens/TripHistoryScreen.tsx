import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../api/supabase';
import { colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';

interface TripHistoryItem {
  id: string;
  vehicle_id: string;
  driver_id: string;
  route_id: string;
  start_location: string;
  end_location: string;
  started_at: string;
  ended_at: string;
  onboard_passengers: number;
  status: 'active' | 'completed' | 'cancelled';
  vehicle: {
    plate_number: string;
    capacity: number;
    body_number?: string;
  };
  route: {
    route_code: string;
    full_route_name: string;
    origin: string;
    destination: string;
  };
  driver?: {
    full_name: string;
    email: string;
  };
}

export default function TripHistoryScreen() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<TripHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'completed' | 'cancelled'>('all');

  useEffect(() => {
    loadTripHistory();
  }, [filter]);

  const loadTripHistory = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('trips')
        .select(`
          *,
          vehicle:vehicles(plate_number, capacity, body_number),
          route:routes(route_code, full_route_name, origin, destination),
          driver:users!trips_driver_id_fkey(full_name, email)
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      // Apply role-based filtering
      if (user?.profile?.role === 'driver') {
        query = query.eq('driver_id', user.profile.id);
      } else if (user?.profile?.role === 'passenger') {
        // Get trips where passenger was onboard
        const { data: passengerTrips } = await supabase
          .from('passenger_trips')
          .select('trip_id')
          .eq('passenger_id', user.profile.id)
          .eq('status', 'completed');

        if (passengerTrips && passengerTrips.length > 0) {
          const tripIds = passengerTrips.map(pt => pt.trip_id);
          query = query.in('id', tripIds);
        } else {
          query = query.eq('id', '00000000-0000-0000-0000-000000000000'); // No trips
        }
      } else if (user?.profile?.role === 'operator') {
        // Get trips for operator's vehicles
        const { data: operatorVehicles } = await supabase
          .from('vehicles')
          .select('id')
          .eq('operator_id', user.profile.id);

        if (operatorVehicles && operatorVehicles.length > 0) {
          const vehicleIds = operatorVehicles.map(v => v.id);
          query = query.in('vehicle_id', vehicleIds);
        } else {
          query = query.eq('vehicle_id', '00000000-0000-0000-0000-000000000000'); // No vehicles
        }
      }
      // Admin sees all trips (no additional filter)

      // Apply status filter
      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error loading trip history:', error);
        Alert.alert('Error', 'Failed to load trip history');
        return;
      }

      setTrips(data || []);
    } catch (error) {
      console.error('Error loading trip history:', error);
      Alert.alert('Error', 'Failed to load trip history');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadTripHistory();
    setRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return colors.success;
      case 'cancelled':
        return colors.error;
      case 'active':
        return colors.primary;
      default:
        return colors.gray4;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return 'checkmark-circle';
      case 'cancelled':
        return 'close-circle';
      case 'active':
        return 'play-circle';
      default:
        return 'help-circle';
    }
  };

  const renderTripItem = ({ item }: { item: TripHistoryItem }) => (
    <TouchableOpacity
      style={styles.tripItem}
      onPress={() => {
        Alert.alert(
          'Trip Details',
          `Vehicle: ${item.vehicle.plate_number}\nRoute: ${item.route.route_code}\nPassengers: ${item.onboard_passengers}\nStarted: ${formatDate(item.started_at)}\n${item.ended_at ? `Ended: ${formatDate(item.ended_at)}` : 'Status: Active'}`
        );
      }}
    >
      <View style={styles.tripHeader}>
        <View style={styles.tripInfo}>
          <Text style={styles.tripRoute}>{item.route.route_code}</Text>
          <Text style={styles.tripVehicle}>{item.vehicle.plate_number}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Ionicons
            name={getStatusIcon(item.status) as any}
            size={16}
            color={getStatusColor(item.status)}
          />
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.tripDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="location" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            {item.route.origin} → {item.route.destination}
          </Text>
        </View>
        
        <View style={styles.detailRow}>
          <Ionicons name="people" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            {item.onboard_passengers} passengers
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="time" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            {formatDate(item.started_at)}
          </Text>
        </View>

        {item.driver && (
          <View style={styles.detailRow}>
            <Ionicons name="person" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}>
              Driver: {item.driver.full_name}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderFilterButton = (filterType: 'all' | 'completed' | 'cancelled', label: string) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        filter === filterType && styles.filterButtonActive
      ]}
      onPress={() => setFilter(filterType)}
    >
      <Text style={[
        styles.filterButtonText,
        filter === filterType && styles.filterButtonTextActive
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="car-outline" size={64} color={colors.gray4} />
      <Text style={styles.emptyStateTitle}>No Trips Found</Text>
      <Text style={styles.emptyStateText}>
        {filter === 'all' 
          ? 'You haven\'t completed any trips yet.'
          : `No ${filter} trips found.`
        }
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Trip History</Text>
        <Text style={styles.headerSubtitle}>
          View your past and current trips
        </Text>
      </View>

      <View style={styles.filters}>
        {renderFilterButton('all', 'All')}
        {renderFilterButton('completed', 'Completed')}
        {renderFilterButton('cancelled', 'Cancelled')}
      </View>

      <FlatList
        data={trips}
        renderItem={renderTripItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={!loading ? renderEmptyState : null}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray2,
  },
  headerTitle: {
    fontSize: typography.fontSize.largeTitle,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
  },
  filters: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  filterButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.gray2,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
  },
  filterButtonText: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
  },
  filterButtonTextActive: {
    color: 'white',
  },
  listContainer: {
    padding: spacing.lg,
  },
  tripItem: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  tripInfo: {
    flex: 1,
  },
  tripRoute: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  tripVehicle: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    gap: spacing.xs,
  },
  statusText: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
  },
  tripDetails: {
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyStateTitle: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});