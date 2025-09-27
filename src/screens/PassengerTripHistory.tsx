import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { supabase } from '../api/supabase';
import { BodyText, Button, Card, Heading1, Heading2 } from '../components/ui';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';

interface PassengerTripHistory {
  id: string;
  trip: {
    id: string;
    started_at: string;
    ended_at?: string;
    status: string;
    driver: {
      full_name: string;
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
  };
  boarded_at: string;
  alighted_at?: string;
  status: 'boarding' | 'onboard' | 'completed' | 'cancelled';
}

export default function PassengerTripHistory() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<PassengerTripHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'completed' | 'onboard' | 'cancelled'>('all');

  useEffect(() => {
    loadTripHistory();
  }, [user?.id, filter]);

  const loadTripHistory = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      let query = supabase
        .from('passenger_trips')
        .select(`
          id,
          boarded_at,
          alighted_at,
          status,
          trip:trips(
            id,
            started_at,
            ended_at,
            status,
            driver:users!trips_driver_id_fkey(full_name),
            vehicle:vehicles(plate_number, body_number),
            route:routes(full_route_name, origin, destination)
          )
        `)
        .eq('passenger_id', user.id)
        .order('created_at', { ascending: false })
        .order('boarded_at', { ascending: false });

      // Apply filter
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
      console.error('Exception loading trip history:', error);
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
      case 'onboard':
        return colors.success;
      case 'completed':
        return colors.primary;
      case 'cancelled':
        return colors.error;
      case 'boarding':
        return colors.warning;
      default:
        return colors.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'onboard':
        return 'play-circle';
      case 'completed':
        return 'checkmark-circle';
      case 'cancelled':
        return 'close-circle';
      case 'boarding':
        return 'time';
      default:
        return 'help-circle';
    }
  };

  const formatDuration = (boardedAt: string, alightedAt?: string) => {
    const start = new Date(boardedAt);
    const end = alightedAt ? new Date(alightedAt) : new Date();
    const diffMs = end.getTime() - start.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    }
    return `${diffMinutes}m`;
  };

  const renderTripCard = (trip: PassengerTripHistory) => (
    <Card key={trip.id} style={styles.tripCard} padding="medium">
      <View style={styles.tripHeader}>
        <View style={styles.tripTitleContainer}>
          <Heading2 style={styles.tripTitle}>
            {trip.trip.route.full_route_name}
          </Heading2>
          <BodyText style={styles.tripMetaText}>
            {trip.trip.vehicle.plate_number}
            {trip.trip.vehicle.body_number && ` • ${trip.trip.vehicle.body_number}`}
          </BodyText>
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
            <BodyText style={styles.detailValue}>{trip.trip.driver.full_name}</BodyText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="time" size={16} color={colors.textSecondary} />
            <BodyText style={styles.detailLabel}>Duration</BodyText>
            <BodyText style={styles.detailValue}>
              {formatDuration(trip.boarded_at, trip.alighted_at)}
            </BodyText>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="calendar" size={16} color={colors.textSecondary} />
            <BodyText style={styles.detailLabel}>Date</BodyText>
            <BodyText style={styles.detailValue}>
              {new Date(trip.boarded_at).toLocaleDateString()}
            </BodyText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="location" size={16} color={colors.textSecondary} />
            <BodyText style={styles.detailLabel}>Route</BodyText>
            <BodyText style={styles.detailValue}>
              {trip.trip.route.origin} → {trip.trip.route.destination}
            </BodyText>
          </View>
        </View>

      </View>
    </Card>
  );

  const renderFilterButtons = () => (
    <View style={styles.filterContainer}>
      {(['all', 'onboard', 'completed', 'cancelled'] as const).map((filterType) => (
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
        <Heading1 style={styles.headerTitle}>My Trip History</Heading1>
        <BodyText style={styles.headerSubtitle}>
          View your past and current trips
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
                  ? 'You haven\'t taken any trips yet.'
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
    minWidth: 60,
  },
  detailValue: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    flex: 1,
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
