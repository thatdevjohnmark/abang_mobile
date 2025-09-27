import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { supabase } from '../../api/supabase';
import { BodyText, Button, Card, Heading1, Heading2 } from '../../components/ui';
import { borderRadius, colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';

interface TripHistory {
  id: string;
  vehicle?: {
    plate_number: string;
    body_number?: string;
  } | null;
  route?: {
    route_code: string;
    full_route_name: string;
    origin: string;
    destination: string;
  } | null;
  driver?: {
    full_name: string;
    email: string;
  } | null;
  onboard_passengers: number;
  status: 'active' | 'completed' | 'cancelled';
  started_at: string;
  ended_at?: string;
  speed?: number;
  start_location: string;
  end_location: string;
}

export default function TripHistoryScreen() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<TripHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'completed' | 'active' | 'cancelled'>('all');

  useEffect(() => {
    console.log('🔄 TripHistoryScreen - useEffect triggered');
    console.log('🔄 TripHistoryScreen - User:', user);
    console.log('🔄 TripHistoryScreen - User profile:', user?.profile);
    console.log('🔄 TripHistoryScreen - Filter:', filter);
    loadTripHistory();
  }, [user?.profile?.id, filter]);

  const loadTripHistory = async () => {
    if (!user?.profile?.id) {
      console.log('❌ TripHistoryScreen - No user profile ID');
      return;
    }

    console.log('🔄 TripHistoryScreen - Loading trip history for user:', user.profile.id);
    setLoading(true);
    try {
      let query = supabase
        .from('trips')
        .select(`
          id,
          onboard_passengers,
          status,
          started_at,
          ended_at,
          speed,
          start_location,
          end_location,
          vehicle:vehicles(plate_number, body_number),
          route:routes(route_code, full_route_name, origin, destination),
          driver:users!trips_driver_id_fkey(full_name, email)
        `)
        .order('started_at', { ascending: false });

      // Apply filter
      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      // For operators, only show trips from their drivers
      if (user.profile.role === 'operator') {
        query = query.eq('driver.operator_id', user.profile.id);
      }

      const { data, error } = await query;

      if (error) {
        console.error('❌ TripHistoryScreen - Error loading trip history:', error);
        Alert.alert('Error', 'Failed to load trip history');
        return;
      }

      console.log('✅ TripHistoryScreen - Loaded trips:', data?.length || 0);
      setTrips(data || []);
    } catch (error) {
      console.error('❌ TripHistoryScreen - Exception loading trip history:', error);
      Alert.alert('Error', 'Failed to load trip history');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTripHistory();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return colors.success;
      case 'completed':
        return colors.primary;
      case 'cancelled':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return 'play-circle';
      case 'completed':
        return 'checkmark-circle';
      case 'cancelled':
        return 'close-circle';
      default:
        return 'help-circle';
    }
  };

  const formatDuration = (startedAt: string, endedAt?: string) => {
    const start = new Date(startedAt);
    const end = endedAt ? new Date(endedAt) : new Date();
    const diffMs = end.getTime() - start.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    }
    return `${diffMinutes}m`;
  };

  const renderTripCard = (trip: TripHistory) => (
    <Card key={trip.id} style={styles.tripCard} padding="medium">
      <View style={styles.tripHeader}>
        <View style={styles.tripTitleContainer}>
          <Heading2 style={styles.tripTitle}>
            {trip.route.route_code} - {trip.route.full_route_name}
          </Heading2>
          <View style={styles.tripMeta}>
            <BodyText style={styles.tripMetaText}>
              {trip.vehicle?.plate_number || 'N/A'}
              {trip.vehicle?.body_number && ` • ${trip.vehicle.body_number}`}
            </BodyText>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) + '15' }]}>
          <Ionicons name={getStatusIcon(trip.status)} size={16} color={getStatusColor(trip.status)} />
          <BodyText style={[styles.statusText, { color: getStatusColor(trip.status) }]}>
            {trip.status.toUpperCase()}
          </BodyText>
        </View>
      </View>

      <View style={styles.tripDetails}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="person" size={16} color={colors.textSecondary} />
            <BodyText style={styles.detailLabel}>Driver</BodyText>
            <BodyText style={styles.detailValue}>{trip.driver.full_name}</BodyText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="people" size={16} color={colors.primary} />
            <BodyText style={styles.detailLabel}>Passengers</BodyText>
            <BodyText style={[styles.detailValue, { color: colors.primary, fontWeight: 'bold' }]}>
              {trip.onboard_passengers}
            </BodyText>
          </View>
        </View>

        {trip.speed && (
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Ionicons name="speedometer" size={16} color={colors.textSecondary} />
              <BodyText style={styles.detailLabel}>Avg Speed</BodyText>
              <BodyText style={styles.detailValue}>{trip.speed} km/h</BodyText>
            </View>
          </View>
        )}

        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="time" size={16} color={colors.textSecondary} />
            <BodyText style={styles.detailLabel}>Duration</BodyText>
            <BodyText style={styles.detailValue}>
              {formatDuration(trip.started_at, trip.ended_at)}
            </BodyText>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="calendar" size={16} color={colors.textSecondary} />
            <BodyText style={styles.detailLabel}>Started</BodyText>
            <BodyText style={styles.detailValue}>
              {new Date(trip.started_at).toLocaleDateString()}
            </BodyText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="location" size={16} color={colors.textSecondary} />
            <BodyText style={styles.detailLabel}>Route</BodyText>
            <BodyText style={styles.detailValue}>
              {trip.route.origin} → {trip.route.destination}
            </BodyText>
          </View>
        </View>
      </View>
    </Card>
  );

  const renderFilterButtons = () => (
    <View style={styles.filterContainer}>
      {(['all', 'active', 'completed', 'cancelled'] as const).map((filterType) => (
        <Button
          key={filterType}
          title={filterType.charAt(0).toUpperCase() + filterType.slice(1)}
          onPress={() => setFilter(filterType)}
          variant={filter === filterType ? 'primary' : 'secondary'}
          size="small"
          style={styles.filterButton}
        />
      ))}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <BodyText>Loading trip history...</BodyText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Heading1 style={styles.headerTitle}>Trip History</Heading1>
        <BodyText style={styles.headerSubtitle}>
          View all trips with passenger statistics
        </BodyText>
      </View>

      {renderFilterButtons()}

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {trips.length === 0 ? (
          <Card style={styles.emptyCard} padding="large">
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={48} color={colors.textSecondary} />
              <Heading2 style={styles.emptyTitle}>No Trips Found</Heading2>
              <BodyText style={styles.emptyText}>
                {filter === 'all' 
                  ? 'No trips have been recorded yet.'
                  : `No ${filter} trips found.`
                }
              </BodyText>
            </View>
          </Card>
        ) : (
          trips.map(renderTripCard)
        )}
      </ScrollView>
    </View>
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
    backgroundColor: colors.background,
  },
  header: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray2,
  },
  headerTitle: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    color: colors.textSecondary,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  filterButton: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: spacing.lg,
  },
  tripCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.white,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  tripTitleContainer: {
    flex: 1,
    marginRight: spacing.sm,
  },
  tripTitle: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  tripMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tripMetaText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.caption1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
  },
  statusText: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.semibold,
  },
  tripDetails: {
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  detailLabel: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.caption1,
    flex: 1,
  },
  detailValue: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
  },
  emptyCard: {
    backgroundColor: colors.white,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyTitle: {
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyText: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
