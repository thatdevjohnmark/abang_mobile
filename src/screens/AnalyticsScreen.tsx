import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Dimensions,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-chart-kit';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../api/supabase';
import { colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';

const { width } = Dimensions.get('window');

interface AnalyticsData {
  totalTrips: number;
  completedTrips: number;
  cancelledTrips: number;
  totalPassengers: number;
  averagePassengersPerTrip: number;
  totalDistance: number;
  averageTripDuration: number;
  tripsByDay: Array<{ day: string; count: number }>;
  passengersByDay: Array<{ day: string; count: number }>;
  statusDistribution: Array<{ status: string; count: number; color: string }>;
  topRoutes: Array<{ route: string; trips: number }>;
}

export default function AnalyticsScreen() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      
      // Get date range (last 30 days)
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);

      let query = supabase
        .from('trips')
        .select(`
          *,
          vehicle:vehicles(plate_number, operator_id),
          route:routes(route_code, full_route_name),
          passenger_trips(count)
        `)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      // Apply role-based filtering
      if (user?.profile?.role === 'driver') {
        query = query.eq('driver_id', user.profile.id);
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
          query = query.eq('vehicle_id', '00000000-0000-0000-0000-000000000000');
        }
      }
      // Admin sees all trips (no additional filter)

      const { data: trips, error } = await query;

      if (error) {
        console.error('Error loading analytics:', error);
        return;
      }

      // Process analytics data
      const processedData = processAnalyticsData(trips || []);
      setAnalytics(processedData);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const processAnalyticsData = (trips: any[]): AnalyticsData => {
    const totalTrips = trips.length;
    const completedTrips = trips.filter(t => t.status === 'completed').length;
    const cancelledTrips = trips.filter(t => t.status === 'cancelled').length;
    const totalPassengers = trips.reduce((sum, trip) => sum + (trip.onboard_passengers || 0), 0);
    const averagePassengersPerTrip = totalTrips > 0 ? totalPassengers / totalTrips : 0;

    // Calculate total distance (simplified)
    const totalDistance = trips.reduce((sum, trip) => {
      return sum + (trip.route?.distance_km || 0);
    }, 0);

    // Calculate average trip duration
    const tripsWithDuration = trips.filter(t => t.started_at && t.ended_at);
    const averageTripDuration = tripsWithDuration.length > 0 
      ? tripsWithDuration.reduce((sum, trip) => {
          const start = new Date(trip.started_at);
          const end = new Date(trip.ended_at);
          return sum + (end.getTime() - start.getTime()) / (1000 * 60); // minutes
        }, 0) / tripsWithDuration.length
      : 0;

    // Group trips by day
    const tripsByDay = groupByDay(trips, 'created_at');
    const passengersByDay = groupByDay(trips, 'created_at', 'onboard_passengers');

    // Status distribution
    const statusDistribution = [
      { status: 'Completed', count: completedTrips, color: colors.success },
      { status: 'Cancelled', count: cancelledTrips, color: colors.error },
      { status: 'Active', count: trips.filter(t => t.status === 'active').length, color: colors.primary },
    ];

    // Top routes
    const routeCounts: { [key: string]: number } = {};
    trips.forEach(trip => {
      const route = trip.route?.route_code || 'Unknown';
      routeCounts[route] = (routeCounts[route] || 0) + 1;
    });
    const topRoutes = Object.entries(routeCounts)
      .map(([route, trips]) => ({ route, trips }))
      .sort((a, b) => b.trips - a.trips)
      .slice(0, 5);

    return {
      totalTrips,
      completedTrips,
      cancelledTrips,
      totalPassengers,
      averagePassengersPerTrip,
      totalDistance,
      averageTripDuration,
      tripsByDay,
      passengersByDay,
      statusDistribution,
      topRoutes,
    };
  };

  const groupByDay = (data: any[], dateField: string, valueField?: string) => {
    const grouped: { [key: string]: number } = {};
    
    data.forEach(item => {
      const date = new Date(item[dateField]);
      const day = date.toISOString().split('T')[0];
      const value = valueField ? (item[valueField] || 0) : 1;
      grouped[day] = (grouped[day] || 0) + value;
    });

    return Object.entries(grouped)
      .map(([day, count]) => ({ day, count }))
      .sort((a, b) => a.day.localeCompare(b.day))
      .slice(-7); // Last 7 days
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  const renderStatCard = (title: string, value: string | number, icon: string, color: string) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statHeader}>
        <Ionicons name={icon as any} size={24} color={color} />
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );

  const renderChart = (title: string, children: React.ReactNode) => (
    <View style={styles.chartContainer}>
      <Text style={styles.chartTitle}>{title}</Text>
      {children}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading analytics...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!analytics) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color={colors.error} />
          <Text style={styles.errorTitle}>No Data Available</Text>
          <Text style={styles.errorText}>
            No analytics data found for the selected period.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const chartConfig = {
    backgroundColor: colors.surface,
    backgroundGradientFrom: colors.surface,
    backgroundGradientTo: colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: colors.primary,
    },
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Analytics</Text>
        <Text style={styles.headerSubtitle}>
          Insights and performance metrics
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Key Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Metrics</Text>
          <View style={styles.statsGrid}>
            {renderStatCard('Total Trips', analytics.totalTrips, 'car', colors.primary)}
            {renderStatCard('Completed', analytics.completedTrips, 'checkmark-circle', colors.success)}
            {renderStatCard('Passengers', analytics.totalPassengers, 'people', colors.secondary)}
            {renderStatCard('Avg Duration', `${analytics.averageTripDuration.toFixed(1)}m`, 'time', colors.warning)}
          </View>
        </View>

        {/* Status Distribution */}
        {analytics.statusDistribution.length > 0 && (
          <View style={styles.section}>
            {renderChart('Trip Status Distribution', (
              <PieChart
                data={analytics.statusDistribution.map(item => ({
                  name: item.status,
                  population: item.count,
                  color: item.color,
                  legendFontColor: colors.textPrimary,
                  legendFontSize: 12,
                }))}
                width={width - spacing.lg * 2}
                height={220}
                chartConfig={chartConfig}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="15"
                center={[10, 0]}
                absolute
              />
            ))}
          </View>
        )}

        {/* Trips Over Time */}
        {analytics.tripsByDay.length > 0 && (
          <View style={styles.section}>
            {renderChart('Trips Over Time (Last 7 Days)', (
              <LineChart
                data={{
                  labels: analytics.tripsByDay.map(item => 
                    new Date(item.day).toLocaleDateString('en', { weekday: 'short' })
                  ),
                  datasets: [{
                    data: analytics.tripsByDay.map(item => item.count),
                    strokeWidth: 2,
                  }],
                }}
                width={width - spacing.lg * 2}
                height={220}
                chartConfig={chartConfig}
                bezier
                style={styles.chart}
              />
            ))}
          </View>
        )}

        {/* Top Routes */}
        {analytics.topRoutes.length > 0 && (
          <View style={styles.section}>
            {renderChart('Top Routes', (
              <BarChart
                data={{
                  labels: analytics.topRoutes.map(item => item.route),
                  datasets: [{
                    data: analytics.topRoutes.map(item => item.trips),
                  }],
                }}
                width={width - spacing.lg * 2}
                height={220}
                chartConfig={chartConfig}
                style={styles.chart}
                showValuesOnTopOfBars
              />
            ))}
          </View>
        )}

        {/* Additional Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Additional Statistics</Text>
          <View style={styles.additionalStats}>
            <View style={styles.additionalStat}>
              <Text style={styles.additionalStatLabel}>Average Passengers per Trip</Text>
              <Text style={styles.additionalStatValue}>
                {analytics.averagePassengersPerTrip.toFixed(1)}
              </Text>
            </View>
            <View style={styles.additionalStat}>
              <Text style={styles.additionalStatLabel}>Total Distance Covered</Text>
              <Text style={styles.additionalStatValue}>
                {analytics.totalDistance.toFixed(1)} km
              </Text>
            </View>
            <View style={styles.additionalStat}>
              <Text style={styles.additionalStatLabel}>Completion Rate</Text>
              <Text style={styles.additionalStatValue}>
                {analytics.totalTrips > 0 
                  ? ((analytics.completedTrips / analytics.totalTrips) * 100).toFixed(1)
                  : 0
                }%
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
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
  content: {
    flex: 1,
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
    padding: spacing.xl,
  },
  errorTitle: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  errorText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    marginHorizontal: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  statTitle: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
  },
  statValue: {
    fontSize: typography.fontSize.title2,
    fontWeight: typography.fontWeight.bold,
  },
  chartContainer: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  chartTitle: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  chart: {
    marginVertical: spacing.sm,
    borderRadius: 16,
  },
  additionalStats: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  additionalStat: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  additionalStatLabel: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  additionalStatValue: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
  },
});
