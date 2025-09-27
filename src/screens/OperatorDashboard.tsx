import React, { useEffect, useState } from 'react';
import {
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { supabase } from '../api/supabase';
import { BodyText, Button, Card, Heading1, Heading2, Input } from '../components/ui';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';
import { User } from '../types';

interface ActiveTrip {
  id: string;
  onboard_passengers: number;
  status: string;
  started_at: string;
  speed?: number;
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
}

interface Driver extends User {
  vehicles_count?: number;
  trips_count?: number;
  active_trip?: ActiveTrip | null;
}

export default function OperatorDashboard() {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // New driver form
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [newDriverEmail, setNewDriverEmail] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newDriverPassword, setNewDriverPassword] = useState('');

  useEffect(() => {
    loadDrivers();
    
    // Set up real-time subscription for trip updates
    const tripsSubscription = supabase
      .channel('trips-updates')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'trips',
          filter: `operator_id=eq.${user?.profile?.id}`
        }, 
        (payload) => {
          console.log('🔄 Real-time trip update:', payload);
          // Refresh drivers data when trip changes
          loadDrivers();
        }
      )
      .subscribe();

    // Set up real-time subscription for passenger trip updates
    const passengerTripsSubscription = supabase
      .channel('passenger-trips-updates')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'passenger_trips'
        }, 
        (payload) => {
          console.log('🔄 Real-time passenger trip update:', payload);
          // Refresh drivers data when passenger trips change
          loadDrivers();
        }
      )
      .subscribe();

    // Periodic refresh every 15 seconds for real-time updates
    const refreshInterval = setInterval(() => {
      loadDrivers();
    }, 15000);

    return () => {
      tripsSubscription.unsubscribe();
      passengerTripsSubscription.unsubscribe();
      clearInterval(refreshInterval);
    };
  }, [user?.profile?.id]);

  const loadDrivers = async () => {
    if (!user?.profile?.id) return;
    
    setLoading(true);
    try {
      // Fetch drivers with their basic info
      const { data: driversData, error: driversError } = await supabase
        .from('users')
        .select(`
          *,
          vehicles:vehicles(count),
          trips:trips(count)
        `)
        .eq('operator_id', user.profile.id)
        .eq('role', 'driver');

      if (driversError) {
        console.error('Error loading drivers:', driversError);
        Alert.alert('Error', 'Failed to load drivers');
        return;
      }

      // Fetch active trips with passenger counts for these drivers
      const driverIds = driversData?.map(d => d.id) || [];
      let activeTripsData: any[] = [];
      
      if (driverIds.length > 0) {
        const { data: tripsData, error: tripsError } = await supabase
          .from('trips')
          .select(`
            id,
            driver_id,
            onboard_passengers,
            status,
            started_at,
            speed,
            vehicle:vehicles(plate_number, capacity, body_number),
            route:routes(route_code, full_route_name, origin, destination)
          `)
          .in('driver_id', driverIds)
          .eq('status', 'active')
          .eq('is_shift_active', true);

        if (tripsError) {
          console.error('Error loading active trips:', tripsError);
        } else {
          activeTripsData = tripsData || [];
        }
      }

      // Combine driver data with active trip information
      const driversWithTrips = driversData?.map(driver => {
        const activeTrip = activeTripsData.find(trip => trip.driver_id === driver.id);
        return {
          ...driver,
          active_trip: activeTrip ? {
            id: activeTrip.id,
            onboard_passengers: activeTrip.onboard_passengers,
            status: activeTrip.status,
            started_at: activeTrip.started_at,
            speed: activeTrip.speed,
            vehicle: activeTrip.vehicle,
            route: activeTrip.route,
          } : null
        };
      }) || [];

      console.log('🔄 OperatorDashboard - Loaded drivers with trips:', driversWithTrips);
      setDrivers(driversWithTrips);
    } catch (error) {
      console.error('Error loading drivers:', error);
      Alert.alert('Error', 'Failed to load drivers');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDrivers();
    setRefreshing(false);
  };

  const createDriver = async () => {
    if (!newDriverEmail || !newDriverName || !newDriverPassword) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (!user?.profile?.id) {
      Alert.alert('Error', 'Operator information not found');
      return;
    }

    setLoading(true);
    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: newDriverEmail,
        password: newDriverPassword,
        email_confirm: true,
      });

      if (authError || !authData.user) {
        Alert.alert('Error', authError?.message || 'Failed to create driver account');
        return;
      }

      // Create user profile
      const { data: userData, error: userError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email: newDriverEmail,
          role: 'driver',
          full_name: newDriverName,
          phone: newDriverPhone,
          operator_id: user.profile.id,
          is_visible: false,
        })
        .select()
        .single();

      if (userError) {
        console.error('Error creating driver profile:', userError);
        Alert.alert('Error', 'Failed to create driver profile');
        return;
      }

      Alert.alert('Success', 'Driver account created successfully!');
      
      // Reset form
      setNewDriverEmail('');
      setNewDriverName('');
      setNewDriverPhone('');
      setNewDriverPassword('');
      setShowAddDriver(false);
      
      // Reload drivers
      await loadDrivers();
    } catch (error) {
      console.error('Error creating driver:', error);
      Alert.alert('Error', 'Failed to create driver account');
    } finally {
      setLoading(false);
    }
  };

  const toggleDriverStatus = async (driverId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ is_visible: !currentStatus })
        .eq('id', driverId);

      if (error) {
        Alert.alert('Error', 'Failed to update driver status');
        return;
      }

      await loadDrivers();
    } catch (error) {
      console.error('Error updating driver status:', error);
      Alert.alert('Error', 'Failed to update driver status');
    }
  };

  const renderDriver = (driver: Driver) => (
    <Card key={driver.id} style={styles.driverCard} padding="medium">
      <View style={styles.driverHeader}>
        <View style={styles.driverInfo}>
          <Heading2 style={styles.driverName}>{driver.full_name}</Heading2>
          <BodyText style={styles.driverEmail}>{driver.email}</BodyText>
          {driver.phone && (
            <BodyText style={styles.driverPhone}>{driver.phone}</BodyText>
          )}
        </View>
        <View style={styles.driverStatus}>
          <Button
            title={driver.is_visible ? 'Online' : 'Offline'}
            onPress={() => toggleDriverStatus(driver.id, driver.is_visible)}
            variant={driver.is_visible ? 'primary' : 'outline'}
            size="small"
          />
        </View>
      </View>
      
      {/* Active Trip Information */}
      {driver.active_trip && (
        <View style={styles.activeTripCard}>
          <View style={styles.tripHeader}>
            <Heading2 style={styles.tripTitle}>Active Trip</Heading2>
            <View style={styles.tripStatus}>
              <BodyText style={styles.tripStatusText}>🟢 {driver.active_trip.status}</BodyText>
            </View>
          </View>
          
          <View style={styles.tripDetails}>
            <View style={styles.tripRow}>
              <BodyText style={styles.tripLabel}>Vehicle:</BodyText>
              <BodyText style={styles.tripValue}>{driver.active_trip.vehicle.plate_number}</BodyText>
            </View>
            <View style={styles.tripRow}>
              <BodyText style={styles.tripLabel}>Route:</BodyText>
              <BodyText style={styles.tripValue}>{driver.active_trip.route.full_route_name}</BodyText>
            </View>
            <View style={styles.tripRow}>
              <BodyText style={styles.tripLabel}>Passengers:</BodyText>
              <BodyText style={styles.tripValue}>
                {driver.active_trip.onboard_passengers} / {driver.active_trip.vehicle.capacity}
              </BodyText>
            </View>
            {driver.active_trip.speed && (
              <View style={styles.tripRow}>
                <BodyText style={styles.tripLabel}>Speed:</BodyText>
                <BodyText style={styles.tripValue}>{driver.active_trip.speed} km/h</BodyText>
              </View>
            )}
            <View style={styles.tripRow}>
              <BodyText style={styles.tripLabel}>Started:</BodyText>
              <BodyText style={styles.tripValue}>
                {new Date(driver.active_trip.started_at).toLocaleTimeString()}
              </BodyText>
            </View>
          </View>
        </View>
      )}
      
      <View style={styles.driverStats}>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Vehicles</BodyText>
          <BodyText style={styles.statValue}>{driver.vehicles_count || 0}</BodyText>
        </View>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Trips</BodyText>
          <BodyText style={styles.statValue}>{driver.trips_count || 0}</BodyText>
        </View>
      </View>
    </Card>
  );

  const renderAddDriverForm = () => (
    <Card style={styles.addDriverCard} padding="medium">
      <Heading2 style={styles.addDriverTitle}>Add New Driver</Heading2>
      
      <Input
        label="Full Name"
        placeholder="Enter driver's full name"
        value={newDriverName}
        onChangeText={setNewDriverName}
        required
      />
      
      <Input
        label="Email"
        placeholder="Enter driver's email"
        value={newDriverEmail}
        onChangeText={setNewDriverEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        required
      />
      
      <Input
        label="Phone Number"
        placeholder="Enter driver's phone number"
        value={newDriverPhone}
        onChangeText={setNewDriverPhone}
        keyboardType="phone-pad"
      />
      
      <Input
        label="Password"
        placeholder="Enter temporary password"
        value={newDriverPassword}
        onChangeText={setNewDriverPassword}
        secureTextEntry
        required
      />
      
      <View style={styles.addDriverActions}>
        <Button
          title="Create Driver"
          onPress={createDriver}
          loading={loading}
          fullWidth
          style={styles.createButton}
        />
        <Button
          title="Cancel"
          onPress={() => setShowAddDriver(false)}
          variant="ghost"
          size="small"
        />
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <Heading1 style={styles.title}>Driver Management</Heading1>
          <BodyText style={styles.subtitle}>
            Manage your drivers and their accounts
          </BodyText>
        </View>

        {!showAddDriver ? (
          <View style={styles.content}>
            <View style={styles.actionBar}>
              <Button
                title="Add New Driver"
                onPress={() => setShowAddDriver(true)}
                style={styles.addButton}
              />
            </View>

            <View style={styles.driversList}>
              {drivers.length === 0 ? (
                <Card style={styles.emptyCard} padding="large">
                  <BodyText textAlign="center" style={styles.emptyText}>
                    No drivers found. Add your first driver to get started.
                  </BodyText>
                </Card>
              ) : (
                drivers.map(renderDriver)
              )}
            </View>
          </View>
        ) : (
          renderAddDriverForm()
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
  scrollView: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  title: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    color: colors.textSecondary,
  },
  content: {
    padding: spacing.lg,
  },
  actionBar: {
    marginBottom: spacing.lg,
  },
  addButton: {
    alignSelf: 'flex-start',
  },
  driversList: {
    gap: spacing.md,
  },
  driverCard: {
    marginBottom: spacing.md,
  },
  driverHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    marginBottom: spacing.xs,
    color: colors.primary,
  },
  driverEmail: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  driverPhone: {
    color: colors.textSecondary,
  },
  driverStatus: {
    marginLeft: spacing.md,
  },
  activeTripCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginTop: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  tripTitle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
  },
  tripStatus: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  tripStatusText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.medium,
    color: colors.white,
  },
  tripDetails: {
    gap: spacing.xs,
  },
  tripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tripLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  tripValue: {
    fontSize: typography.fontSize.sm,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
  },
  driverStats: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
  },
  emptyCard: {
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
  },
  addDriverCard: {
    margin: spacing.lg,
  },
  addDriverTitle: {
    marginBottom: spacing.lg,
    color: colors.textPrimary,
  },
  addDriverActions: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  createButton: {
    marginBottom: spacing.sm,
  },
});
