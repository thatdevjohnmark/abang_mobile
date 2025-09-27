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

interface TripHistory {
  id: string;
  vehicle: {
    plate_number: string;
    body_number?: string;
  };
  route: {
    route_code: string;
    full_route_name: string;
    origin: string;
    destination: string;
  };
  onboard_passengers: number;
  status: 'active' | 'completed' | 'cancelled';
  started_at: string;
  ended_at?: string;
  speed?: number;
  start_location: string;
  end_location: string;
}

export default function DriverTripHistory() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<TripHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'completed' | 'active' | 'cancelled'>('all');

  useEffect(() => {
    console.log('🔄 DriverTripHistory - useEffect triggered');
    console.log('🔄 DriverTripHistory - User:', user);
    console.log('🔄 DriverTripHistory - User profile:', user?.profile);
    console.log('🔄 DriverTripHistory - Filter:', filter);
    loadTripHistory();
  }, [user?.profile?.id, filter]);

  const loadTripHistory = async () => {
    if (!user?.profile?.id) {
      console.log('❌ DriverTripHistory - No user profile ID');
      return;
    }

    console.log('🔄 DriverTripHistory - Loading trip history for driver:', user.profile.id);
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
          route:routes(route_code, full_route_name, origin, destination)
        `)
        .eq('driver_id', user.profile.id)
        .order('started_at', { ascending: false });

      // Apply filter
      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      console.log('🔄 DriverTripHistory - Query filter:', filter);
      const { data, error } = await query;

      if (error) {
        console.error('❌ DriverTripHistory - Error loading trip history:', error);
        Alert.alert('Error', `Failed to load trip history: ${error.message}`);
        return;
      }

      console.log('✅ DriverTripHistory - Loaded trips:', data);
      console.log('📊 DriverTripHistory - Number of trips found:', data?.length || 0);
      setTrips(data || []);
    } catch (error) {
      console.error('❌ DriverTripHistory - Exception loading trip history:', error);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return colors.warning;
      case 'completed': return colors.success;
      case 'cancelled': return colors.error;
      default: return colors.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return 'play-circle';
      case 'completed': return 'checkmark-circle';
      case 'cancelled': return 'close-circle';
      default: return 'help-circle';
    }
  };

  const formatDuration = (startTime: string, endTime?: string) => {
    if (!endTime) return 'In Progress';
    
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end.getTime() - start.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 60) {
      return `${diffMins} minutes`;
    } else {
      const hours = Math.floor(diffMins / 60);
      const mins = diffMins % 60;
      return `${hours}h ${mins}m`;
    }
  };

  const renderTripCard = (trip: TripHistory) => (
    <Card key={trip.id} style={styles.tripCard} padding="medium">
      <View style={styles.tripHeader}>
        <View style={styles.tripInfo}>
          <Heading2 style={styles.routeName}>{trip.route.full_route_name}</Heading2>
          <BodyText style={styles.routeCode}>{trip.route.route_code}</BodyText>
        </View>
        <View style={styles.statusContainer}>
          <Ionicons 
            name={getStatusIcon(trip.status)} 
            size={20} 
            color={getStatusColor(trip.status)} 
          />
          <BodyText style={[styles.statusText, { color: getStatusColor(trip.status) }]}>
            {trip.status.toUpperCase()}
          </BodyText>
        </View>
      </View>

      <View style={styles.tripDetails}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="car" size={16} color={colors.textSecondary} />
            <BodyText style={styles.detailLabel}>Vehicle</BodyText>
            <BodyText style={styles.detailValue}>
              {trip.vehicle.plate_number}
              {trip.vehicle.body_number && ` • ${trip.vehicle.body_number}`}
            </BodyText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="people" size={16} color={colors.primary} />
            <BodyText style={styles.detailLabel}>Passengers</BodyText>
            <BodyText style={styles.detailValue}>{trip.onboard_passengers}</BodyText>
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
            <BodyText style={styles.detailLabel}>Date</BodyText>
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
      {(['all', 'completed', 'active', 'cancelled'] as const).map((filterType) => (
        <Button
          key={filterType}
          title={filterType.charAt(0).toUpperCase() + filterType.slice(1)}
          onPress={() => setFilter(filterType)}
          variant={filter === filterType ? 'primary' : 'outline'}
          size="small"
          style={styles.filterButton}
        />
      ))}
    </View>
  );

  const renderEmptyState = () => (
    <Card style={styles.emptyCard} padding="large">
      <View style={styles.emptyContent}>
        <Ionicons name="time-outline" size={64} color={colors.textSecondary} />
        <Heading2 style={styles.emptyTitle}>No Trips Found</Heading2>
        <BodyText style={styles.emptyText} textAlign="center">
          {filter === 'all' 
            ? "You haven't completed any trips yet. Start your first shift to see your trip history here."
            : `No ${filter} trips found. Try changing the filter to see more trips.`
          }
        </BodyText>
        <Button
          title="Debug: Check All Trips"
          onPress={async () => {
            console.log('🔍 Debug: Checking all trips in database...');
            const { data: allTrips, error } = await supabase
              .from('trips')
              .select('*')
              .order('started_at', { ascending: false });
            
            console.log('🔍 All trips in database:', allTrips);
            console.log('🔍 Current user profile:', user?.profile);
            
            if (error) {
              console.error('🔍 Error fetching all trips:', error);
            }
          }}
          variant="outline"
          size="small"
          style={{ marginTop: spacing.md }}
        />
      </View>
    </Card>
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
        <Heading1 style={styles.title}>Trip History</Heading1>
        <BodyText style={styles.subtitle}>
          View your completed and active trips
        </BodyText>
      </View>

      {renderFilterButtons()}

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {trips.length === 0 ? (
          renderEmptyState()
        ) : (
          <View style={styles.tripsList}>
            {trips.map(renderTripCard)}
          </View>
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
    paddingBottom: spacing.md,
  },
  title: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  filterButton: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  tripsList: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  tripCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    shadowColor: colors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
  routeName: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  routeCode: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    marginLeft: spacing.xs,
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
  },
  detailLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    marginRight: spacing.xs,
  },
  detailValue: {
    fontSize: typography.fontSize.sm,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
    flex: 1,
  },
  emptyCard: {
    margin: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
  },
  emptyContent: {
    alignItems: 'center',
  },
  emptyTitle: {
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
  },
});
