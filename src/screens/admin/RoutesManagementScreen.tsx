import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../../api/supabase';
import { BodyText, Button, Card, Input, Title2 } from '../../components/ui';
import { colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';

interface Route {
  id: string;
  route_code: string;
  origin: string;
  destination: string;
  suffix?: string;
  full_route_name: string;
  distance_km?: number;
  estimated_duration_minutes?: number;
  is_active: boolean;
  operator_id?: string;
  operator_name?: string;
  created_at: string;
  updated_at: string;
}

export default function RoutesManagementScreen() {
  const { user } = useAuth();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add route form
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [newRouteCode, setNewRouteCode] = useState('');
  const [newRouteOrigin, setNewRouteOrigin] = useState('');
  const [newRouteDestination, setNewRouteDestination] = useState('');
  const [newRouteSuffix, setNewRouteSuffix] = useState('');
  const [newRouteDistance, setNewRouteDistance] = useState('');
  const [newRouteDuration, setNewRouteDuration] = useState('');

  // Edit route form
  const [showEditRoute, setShowEditRoute] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [editRouteCode, setEditRouteCode] = useState('');
  const [editRouteOrigin, setEditRouteOrigin] = useState('');
  const [editRouteDestination, setEditRouteDestination] = useState('');
  const [editRouteSuffix, setEditRouteSuffix] = useState('');
  const [editRouteDistance, setEditRouteDistance] = useState('');
  const [editRouteDuration, setEditRouteDuration] = useState('');
  const [editRouteActive, setEditRouteActive] = useState(true);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  useEffect(() => {
    loadRoutes();
  }, []);

  const loadRoutes = async () => {
    try {
      setLoading(true);
      console.log('🔍 Loading routes...');
      
      let query = supabase
        .from('routes')
        .select(`
          *,
          operator:users!routes_operator_id_fkey(full_name)
        `);

      // Filter routes based on user role
      const userRole = user?.profile?.role;
      // Both admins and operators can see all routes
      // Admins can edit all routes, operators can only add new routes

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error loading routes:', error);
        return;
      }

      console.log('✅ Routes loaded:', data);
      
      const routesWithOperatorNames = data?.map(route => ({
        ...route,
        operator_name: route.operator?.full_name || 'Unknown Operator'
      })) || [];

      setRoutes(routesWithOperatorNames);
    } catch (error) {
      console.error('💥 Error loading routes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRoutes();
    setRefreshing(false);
  };

  const validateRouteForm = () => {
    const errors: string[] = [];

    if (!newRouteCode?.trim()) {
      errors.push('Route code is required');
    }

    if (!newRouteOrigin?.trim()) {
      errors.push('Origin is required');
    }

    if (!newRouteDestination?.trim()) {
      errors.push('Destination is required');
    }

    if (newRouteDistance && isNaN(Number(newRouteDistance))) {
      errors.push('Distance must be a valid number');
    }

    if (newRouteDuration && isNaN(Number(newRouteDuration))) {
      errors.push('Duration must be a valid number');
    }

    return errors;
  };

  const createRoute = async () => {
    const validationErrors = validateRouteForm();
    if (validationErrors.length > 0) {
      Alert.alert('Validation Error', validationErrors.join('\n'));
      return;
    }

    setLoading(true);
    try {
      console.log('🚀 Creating route...');
      
      // Check if route code already exists
      const { data: existingRoute, error: checkError } = await supabase
        .from('routes')
        .select('id, route_code')
        .eq('route_code', newRouteCode.trim())
        .single();

      if (existingRoute) {
        Alert.alert('Error', 'A route with this code already exists');
        return;
      }

      // Generate full route name
      const fullRouteName = `${newRouteOrigin.trim()} - ${newRouteDestination.trim()}${newRouteSuffix.trim() ? ' ' + newRouteSuffix.trim() : ''}`;

      const routeData = {
        route_code: newRouteCode.trim(),
        origin: newRouteOrigin.trim(),
        destination: newRouteDestination.trim(),
        suffix: newRouteSuffix.trim() || null,
        full_route_name: fullRouteName,
        distance_km: newRouteDistance ? parseFloat(newRouteDistance) : null,
        estimated_duration_minutes: newRouteDuration ? parseInt(newRouteDuration) : null,
        is_active: true,
        operator_id: user?.profile?.id, // Current admin as operator
      };
      
      console.log('📤 Inserting route data:', routeData);
      
      const { data, error } = await supabase
        .from('routes')
        .insert([routeData])
        .select()
        .single();

      if (error) {
        console.error('Error inserting route:', error);
        Alert.alert('Error', error.message || 'Failed to create route');
        return;
      }

      console.log('✅ Route created successfully:', data);

      Alert.alert('Success', 'Route created successfully!', [
        {
          text: 'OK',
          onPress: () => {
            // Reset form
            setShowAddRoute(false);
            setNewRouteCode('');
            setNewRouteOrigin('');
            setNewRouteDestination('');
            setNewRouteSuffix('');
            setNewRouteDistance('');
            setNewRouteDuration('');
            // Reload routes
            loadRoutes();
          }
        }
      ]);
    } catch (error) {
      console.error('Error creating route:', error);
      Alert.alert('Error', 'Failed to create route. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const editRoute = async () => {
    if (!selectedRoute || !editRouteCode || !editRouteOrigin || !editRouteDestination) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const fullRouteName = `${editRouteOrigin.trim()} - ${editRouteDestination.trim()}${editRouteSuffix.trim() ? ' ' + editRouteSuffix.trim() : ''}`;

      const { error } = await supabase
        .from('routes')
        .update({
          route_code: editRouteCode.trim(),
          origin: editRouteOrigin.trim(),
          destination: editRouteDestination.trim(),
          suffix: editRouteSuffix.trim() || null,
          full_route_name: fullRouteName,
          distance_km: editRouteDistance ? parseFloat(editRouteDistance) : null,
          estimated_duration_minutes: editRouteDuration ? parseInt(editRouteDuration) : null,
          is_active: editRouteActive,
        })
        .eq('id', selectedRoute.id);

      if (error) {
        console.error('Error updating route:', error);
        Alert.alert('Error', 'Failed to update route');
        return;
      }

      Alert.alert('Success', 'Route updated successfully!');
      setShowEditRoute(false);
      setSelectedRoute(null);
      await loadRoutes();
    } catch (error) {
      console.error('Error updating route:', error);
      Alert.alert('Error', 'Failed to update route');
    } finally {
      setLoading(false);
    }
  };

  const toggleRouteStatus = async (routeId: string, currentStatus: boolean) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('routes')
        .update({ is_active: !currentStatus })
        .eq('id', routeId);

      if (error) {
        console.error('Error updating route status:', error);
        Alert.alert('Error', 'Failed to update route status');
        return;
      }

      await loadRoutes();
    } catch (error) {
      console.error('Error updating route status:', error);
      Alert.alert('Error', 'Failed to update route status');
    } finally {
      setLoading(false);
    }
  };

  const deleteRoute = async (route: Route) => {
    Alert.alert(
      'Delete Route',
      `⚠️ WARNING: This will permanently delete route "${route.route_code}" and all associated data.\n\nThis action cannot be undone!\n\nAre you absolutely sure?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              // First check if route has active trips
              const { count: activeTripsCount } = await supabase
                .from('trips')
                .select('*', { count: 'exact', head: true })
                .eq('route_id', route.id)
                .eq('status', 'active');

              if (activeTripsCount > 0) {
                Alert.alert(
                  'Cannot Delete Route',
                  `This route has ${activeTripsCount} active trip(s). Please complete or cancel the trips first.`,
                  [{ text: 'OK' }]
                );
                return;
              }

              // Check if route has any trips (completed or cancelled)
              const { count: allTripsCount } = await supabase
                .from('trips')
                .select('*', { count: 'exact', head: true })
                .eq('route_id', route.id);

              if (allTripsCount > 0) {
                Alert.alert(
                  'Route Has Trip History',
                  `This route has ${allTripsCount} trip(s) in the system. Deleting it will permanently remove:\n\n• All trip records\n• All passenger trip records\n• All location data\n• The route record\n\nThis action cannot be undone!\n\nDo you want to continue?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete Anyway',
                      style: 'destructive',
                      onPress: async () => {
                        await performRouteDeletionWithTripCleanup(route);
                      }
                    }
                  ]
                );
                return;
              }

              await performRouteDeletion(route);
            } catch (error) {
              console.error('Error deleting route:', error);
              Alert.alert('Error', 'Failed to delete route');
            }
          },
        },
      ]
    );
  };

  const performRouteDeletion = async (route: Route) => {
    try {
      // Delete the route
      const { error } = await supabase
        .from('routes')
        .delete()
        .eq('id', route.id);

      if (error) {
        console.error('Error deleting route:', error);
        Alert.alert('Error', 'Failed to delete route');
        return;
      }

      Alert.alert('Success', 'Route deleted permanently');
      await loadRoutes();
    } catch (error) {
      console.error('Error deleting route:', error);
      Alert.alert('Error', 'Failed to delete route');
    }
  };

  const performRouteDeletionWithTripCleanup = async (route: Route) => {
    try {
      console.log('🗑️ Starting route deletion with trip cleanup for:', route.route_code);
      
      // Step 1: Delete all passenger_trips associated with trips of this route
      const { data: trips } = await supabase
        .from('trips')
        .select('id')
        .eq('route_id', route.id);

      if (trips && trips.length > 0) {
        const tripIds = trips.map(trip => trip.id);
        console.log('🗑️ Found trips to clean up:', tripIds);

        // Delete passenger_trips first
        const { error: passengerTripsError } = await supabase
          .from('passenger_trips')
          .delete()
          .in('trip_id', tripIds);

        if (passengerTripsError) {
          console.error('Error deleting passenger trips:', passengerTripsError);
          Alert.alert('Error', 'Failed to delete associated passenger trips');
          return;
        }

        // Delete locations associated with these trips
        const { error: locationsError } = await supabase
          .from('locations')
          .delete()
          .in('trip_id', tripIds);

        if (locationsError) {
          console.error('Error deleting trip locations:', locationsError);
          // Continue anyway, this might not be critical
        }

        // Delete the trips
        const { error: tripsError } = await supabase
          .from('trips')
          .delete()
          .eq('route_id', route.id);

        if (tripsError) {
          console.error('Error deleting trips:', tripsError);
          Alert.alert('Error', 'Failed to delete associated trips');
          return;
        }

        console.log('✅ Successfully cleaned up trips and related data');
      }

      // Step 2: Delete the route
      const { error: routeError } = await supabase
        .from('routes')
        .delete()
        .eq('id', route.id);

      if (routeError) {
        console.error('Error deleting route:', routeError);
        Alert.alert('Error', 'Failed to delete route');
        return;
      }

      console.log('✅ Route deleted successfully');
      Alert.alert('Success', 'Route and all associated data deleted permanently');
      await loadRoutes();
    } catch (error) {
      console.error('Error deleting route with cleanup:', error);
      Alert.alert('Error', 'Failed to delete route');
    }
  };

  const openEditRoute = (route: Route) => {
    setSelectedRoute(route);
    setEditRouteCode(route.route_code);
    setEditRouteOrigin(route.origin);
    setEditRouteDestination(route.destination);
    setEditRouteSuffix(route.suffix || '');
    setEditRouteDistance(route.distance_km?.toString() || '');
    setEditRouteDuration(route.estimated_duration_minutes?.toString() || '');
    setEditRouteActive(route.is_active);
    setShowEditRoute(true);
  };

  const filteredRoutes = routes.filter(route => {
    const matchesSearch = route.full_route_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         route.route_code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && route.is_active) ||
                         (statusFilter === 'inactive' && !route.is_active);
    return matchesSearch && matchesStatus;
  });

  const renderRoute = (route: Route) => {
    const userRole = user?.profile?.role;
    const isOperator = userRole === 'operator';
    const canEdit = !isOperator; // Only admins can edit routes
    
    return (
      <Card key={route.id} style={styles.routeCard} padding="medium">
        <View style={styles.routeHeader}>
          <View style={styles.routeInfo}>
            <Title2 style={styles.routeCode}>{route.route_code}</Title2>
            <BodyText style={styles.routeName}>{route.full_route_name}</BodyText>
            {route.operator_name && (
              <BodyText style={styles.operatorName}>Operator: {route.operator_name}</BodyText>
            )}
          </View>
          <View style={styles.routeActions}>
            {canEdit ? (
              <TouchableOpacity
                style={[styles.statusButton, route.is_active ? styles.activeButton : styles.inactiveButton]}
                onPress={() => toggleRouteStatus(route.id, route.is_active)}
              >
                <BodyText style={[styles.statusText, route.is_active ? styles.activeText : styles.inactiveText]}>
                  {route.is_active ? 'Active' : 'Inactive'}
                </BodyText>
              </TouchableOpacity>
            ) : (
              <View style={[styles.statusButton, route.is_active ? styles.activeButton : styles.inactiveButton, styles.readOnlyStatus]}>
                <BodyText style={[styles.statusText, route.is_active ? styles.activeText : styles.inactiveText]}>
                  {route.is_active ? 'Active' : 'Inactive'}
                </BodyText>
              </View>
            )}
            {canEdit && (
              <>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => openEditRoute(route)}
                >
                  <Ionicons name="pencil-sharp" size={20} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.permanentDeleteButton]}
                  onPress={() => deleteRoute(route)}
                >
                  <Ionicons name="trash-sharp" size={16} color={colors.error} />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
        
        <View style={styles.routeDetails}>
          {route.distance_km && (
            <BodyText style={styles.detailText}>Distance: {route.distance_km} km</BodyText>
          )}
          {route.estimated_duration_minutes && (
            <BodyText style={styles.detailText}>Duration: {route.estimated_duration_minutes} min</BodyText>
          )}
        </View>
      </Card>
    );
  };

  const renderAddRouteForm = () => (
    <Card style={styles.formCard} padding="medium">
      <View style={styles.formHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setShowAddRoute(false)}
        >
          <Ionicons name="arrow-back-sharp" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Title2 style={styles.formTitle}>Add New Route</Title2>
      </View>
      
      <Input
        label="Route Code *"
        value={newRouteCode}
        onChangeText={setNewRouteCode}
        placeholder="e.g., SJ-CAB-VIA-MUNOZ"
        style={styles.input}
      />
      
      <Input
        label="Origin *"
        value={newRouteOrigin}
        onChangeText={setNewRouteOrigin}
        placeholder="e.g., San Jose City"
        style={styles.input}
      />
      
      <Input
        label="Destination *"
        value={newRouteDestination}
        onChangeText={setNewRouteDestination}
        placeholder="e.g., Cabanatuan"
        style={styles.input}
      />
      
      <Input
        label="Suffix"
        value={newRouteSuffix}
        onChangeText={setNewRouteSuffix}
        placeholder="e.g., VIA MUNOZ TALAVERA ROAD"
        style={styles.input}
      />
      
      <Input
        label="Distance (km)"
        value={newRouteDistance}
        onChangeText={setNewRouteDistance}
        placeholder="e.g., 45.5"
        keyboardType="numeric"
        style={styles.input}
      />
      
      <Input
        label="Duration (minutes)"
        value={newRouteDuration}
        onChangeText={setNewRouteDuration}
        placeholder="e.g., 60"
        keyboardType="numeric"
        style={styles.input}
      />
      
      <View style={styles.formActions}>
        <Button
          title="Cancel"
          onPress={() => setShowAddRoute(false)}
          style={[styles.button, styles.cancelButton]}
        />
        <Button
          title="Create Route"
          onPress={createRoute}
          style={[styles.button, styles.createButton]}
          loading={loading}
        />
      </View>
    </Card>
  );

  const renderEditRouteForm = () => (
    <Card style={styles.formCard} padding="medium">
      <View style={styles.formHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setShowEditRoute(false)}
        >
          <Ionicons name="arrow-back-sharp" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Title2 style={styles.formTitle}>Edit Route</Title2>
      </View>
      
      <Input
        label="Route Code"
        value={editRouteCode}
        onChangeText={setEditRouteCode}
        placeholder="e.g., SJ-CAB-VIA-MUNOZ"
        style={styles.input}
      />
      
      <Input
        label="Origin"
        value={editRouteOrigin}
        onChangeText={setEditRouteOrigin}
        placeholder="e.g., San Jose City"
        style={styles.input}
      />
      
      <Input
        label="Destination"
        value={editRouteDestination}
        onChangeText={setEditRouteDestination}
        placeholder="e.g., Cabanatuan"
        style={styles.input}
      />
      
      <Input
        label="Suffix"
        value={editRouteSuffix}
        onChangeText={setEditRouteSuffix}
        placeholder="e.g., VIA MUNOZ TALAVERA ROAD"
        style={styles.input}
      />
      
      <Input
        label="Distance (km)"
        value={editRouteDistance}
        onChangeText={setEditRouteDistance}
        placeholder="e.g., 45.5"
        keyboardType="numeric"
        style={styles.input}
      />
      
      <Input
        label="Duration (minutes)"
        value={editRouteDuration}
        onChangeText={setEditRouteDuration}
        placeholder="e.g., 60"
        keyboardType="numeric"
        style={styles.input}
      />
      
      <View style={styles.toggleContainer}>
        <BodyText style={styles.toggleLabel}>Active Status</BodyText>
        <TouchableOpacity
          style={styles.toggle}
          onPress={() => setEditRouteActive(!editRouteActive)}
        >
          <View style={[styles.toggleTrack, editRouteActive && styles.toggleTrackActive]}>
            <View style={[styles.toggleThumb, editRouteActive && styles.toggleThumbActive]} />
          </View>
          <BodyText style={styles.toggleText}>
            {editRouteActive ? 'Active' : 'Inactive'}
          </BodyText>
        </TouchableOpacity>
      </View>
      
      <View style={styles.formActions}>
        <Button
          title="Cancel"
          onPress={() => setShowEditRoute(false)}
          style={[styles.button, styles.cancelButton]}
        />
        <Button
          title="Update Route"
          onPress={editRoute}
          style={[styles.button, styles.createButton]}
          loading={loading}
        />
      </View>
    </Card>
  );

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search routes by name or code..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholderTextColor={colors.gray500}
      />
      <Ionicons name="search-sharp" size={20} color={colors.gray500} style={styles.searchIcon} />
    </View>
  );

  const renderFilterBar = () => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
      <TouchableOpacity
        style={[styles.filterChip, statusFilter === 'all' && styles.filterChipActive]}
        onPress={() => setStatusFilter('all')}
      >
        <BodyText style={[styles.filterChipText, statusFilter === 'all' && styles.filterChipTextActive]}>
          All Routes
        </BodyText>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.filterChip, statusFilter === 'active' && styles.filterChipActive]}
        onPress={() => setStatusFilter('active')}
      >
        <BodyText style={[styles.filterChipText, statusFilter === 'active' && styles.filterChipTextActive]}>
          Active
        </BodyText>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.filterChip, statusFilter === 'inactive' && styles.filterChipActive]}
        onPress={() => setStatusFilter('inactive')}
      >
        <BodyText style={[styles.filterChipText, statusFilter === 'inactive' && styles.filterChipTextActive]}>
          Inactive
        </BodyText>
      </TouchableOpacity>
    </ScrollView>
  );



  if (showAddRoute) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {renderAddRouteForm()}
      </ScrollView>
    );
  }

  if (showEditRoute) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {renderEditRouteForm()}
      </ScrollView>
    );
  }

  const userRole = user?.profile?.role;
  const isOperator = userRole === 'operator';
  const pageTitle = isOperator ? 'All Routes' : 'Routes Management';
  const pageSubtitle = isOperator ? 'View all available routes' : 'Manage system routes';

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        >
        {renderSearchBar()}
        {renderFilterBar()}
        
        {loading && routes.length === 0 ? (
          <View style={styles.loadingContainer}>
            <BodyText>Loading routes...</BodyText>
          </View>
        ) : filteredRoutes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <BodyText style={styles.emptyText}>
              {searchQuery ? 'No routes found matching your search.' : 'No routes found.'}
            </BodyText>
          </View>
        ) : (
          filteredRoutes.map(renderRoute)
        )}
        
        <View style={styles.bottomSpacing} />
      </ScrollView>
      
      {/* Floating Add Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowAddRoute(true)}
      >
        <Ionicons name="add-sharp" size={24} color={colors.white} />
      </TouchableOpacity>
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
  contentContainer: {
    padding: spacing.md,
  },
  title: {
    marginBottom: spacing.lg,
    color: colors.textPrimary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  searchIcon: {
    marginLeft: spacing.xs,
  },
  filterContainer: {
    marginBottom: spacing.lg,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    backgroundColor: colors.gray100,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  routeCard: {
    marginBottom: spacing.md,
  },
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  routeInfo: {
    flex: 1,
  },
  routeCode: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  routeName: {
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  operatorName: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  routeActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    marginRight: spacing.sm,
  },
  activeButton: {
    backgroundColor: colors.success,
  },
  inactiveButton: {
    backgroundColor: colors.gray300,
  },
  statusText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.medium,
  },
  activeText: {
    color: colors.white,
  },
  inactiveText: {
    color: colors.textSecondary,
  },
  readOnlyStatus: {
    opacity: 0.7,
  },
  editButton: {
    padding: spacing.xs,
  },
  actionButton: {
    padding: spacing.xs,
    borderRadius: 6,
  },
  permanentDeleteButton: {
    backgroundColor: colors.error + '20',
    borderColor: colors.error,
    borderWidth: 1,
  },
  routeDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  detailText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    backgroundColor: colors.gray100,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  formCard: {
    marginBottom: spacing.lg,
  },
  formTitle: {
    marginBottom: spacing.lg,
    color: colors.textPrimary,
  },
  input: {
    marginBottom: spacing.md,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  toggleLabel: {
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleTrack: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gray300,
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  toggleTrackActive: {
    backgroundColor: colors.primary,
  },
  toggleThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.white,
    marginLeft: 2,
  },
  toggleThumbActive: {
    marginLeft: 22,
  },
  toggleText: {
    fontSize: typography.fontSize.sm,
    color: colors.textPrimary,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  button: {
    flex: 1,
  },
  cancelButton: {
    backgroundColor: colors.gray300,
  },
  createButton: {
    backgroundColor: colors.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  bottomSpacing: {
    height: 100, // Space for floating button
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  backButton: {
    marginRight: spacing.md,
    padding: spacing.sm,
  },
});
