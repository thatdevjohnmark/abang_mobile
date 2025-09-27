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
import { BodyText, Button, Card, Input, Title1, Title2 } from '../../components/ui';
import { colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';
import { testDatabaseConnection } from '../../utils/testDatabase';

interface Vehicle {
  id: string;
  plate_number: string;
  body_number?: string;
  capacity: number;
  status: 'available' | 'in_use' | 'maintenance';
  current_latitude?: number;
  current_longitude?: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  operator_id: string;
  operator_name?: string;
  driver_id?: string;
  driver_name?: string;
}

interface User {
  id: string;
  full_name: string;
  role: string;
}

interface UserWithVehicleInfo extends User {
  assigned_vehicle?: string | null; // For drivers: plate number of assigned vehicle
}

export default function VehiclesManagementScreen() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add vehicle form
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehiclePlate, setNewVehiclePlate] = useState('');
  const [newVehicleBodyNumber, setNewVehicleBodyNumber] = useState('');
  const [newVehicleCapacity, setNewVehicleCapacity] = useState('');
  const [newVehicleOperator, setNewVehicleOperator] = useState('');
  const [newVehicleDriver, setNewVehicleDriver] = useState('');
  
  // Edit vehicle form
  const [editVehiclePlate, setEditVehiclePlate] = useState('');
  const [editVehicleBodyNumber, setEditVehicleBodyNumber] = useState('');
  const [editVehicleCapacity, setEditVehicleCapacity] = useState('');
  const [editVehicleStatus, setEditVehicleStatus] = useState<'available' | 'in_use' | 'maintenance'>('available');
  const [editVehicleVisible, setEditVehicleVisible] = useState(false);
  const [editVehicleOperator, setEditVehicleOperator] = useState('');
  const [editVehicleDriver, setEditVehicleDriver] = useState('');
  const [showEditVehicle, setShowEditVehicle] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'in_use' | 'maintenance' | 'banned'>('all');

  // Available operators and drivers for dropdowns
  const [operators, setOperators] = useState<User[]>([]);
  const [drivers, setDrivers] = useState<UserWithVehicleInfo[]>([]);

  useEffect(() => {
    // Test database connection first
    testDatabaseConnection().then((success) => {
      if (success) {
        console.log('✅ Database test passed, loading vehicles...');
        loadVehicles();
        loadOperatorsAndDrivers();
      } else {
        console.log('❌ Database test failed');
      }
    });
  }, []);

  const loadOperatorsAndDrivers = async () => {
    try {
      // Load operators
      const { data: operatorsData } = await supabase
        .from('users')
        .select('id, full_name, role')
        .eq('role', 'operator')
        .eq('is_visible', true);

      // Load drivers with vehicle assignment info
      const { data: driversData } = await supabase
        .from('users')
        .select('id, full_name, role')
        .eq('role', 'driver')
        .eq('is_visible', true);

      // Get vehicle assignments for drivers
      const driversWithVehicleInfo = await Promise.all(
        (driversData || []).map(async (driver) => {
          const { data: vehicleData } = await supabase
            .from('vehicles')
            .select('plate_number')
            .eq('driver_id', driver.id)
            .eq('is_visible', true)
            .single();

          return {
            ...driver,
            assigned_vehicle: vehicleData?.plate_number || null,
          };
        })
      );

      setOperators(operatorsData || []);
      setDrivers(driversWithVehicleInfo);
    } catch (error) {
      console.error('Error loading operators and drivers:', error);
    }
  };

  const loadVehicles = async () => {
    setLoading(true);
    try {
      // Fetch vehicles with basic info
      const { data, error } = await supabase
        .from('vehicles')
        .select('id, plate_number, body_number, capacity, status, is_visible, created_at, updated_at, operator_id, driver_id')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading vehicles:', error);
        Alert.alert('Error', `Failed to load vehicles: ${error.message}`);
        return;
      }

      console.log('Vehicles data:', data);

      // Get operator and driver names separately
      const vehiclesWithDetails = await Promise.all(
        (data || []).map(async (vehicle) => {
          let operatorName = 'Unknown Operator';
          let driverName = 'No Driver';

          // Get operator name
          if (vehicle.operator_id) {
            const { data: operatorData } = await supabase
              .from('users')
              .select('full_name')
              .eq('id', vehicle.operator_id)
              .single();
            
            operatorName = operatorData?.full_name || 'Unknown Operator';
          }

          // Get driver name
          if (vehicle.driver_id) {
            const { data: driverData } = await supabase
              .from('users')
              .select('full_name')
              .eq('id', vehicle.driver_id)
              .single();
            
            driverName = driverData?.full_name || 'Unknown Driver';
          }

          return {
            ...vehicle,
            operator_name: operatorName,
            driver_name: driverName,
          };
        })
      );

      setVehicles(vehiclesWithDetails);
    } catch (error) {
      console.error('Error loading vehicles:', error);
      Alert.alert('Error', 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadVehicles();
    await loadOperatorsAndDrivers();
    setRefreshing(false);
  };

  const createVehicle = async () => {
    if (!newVehiclePlate || !newVehicleCapacity || !newVehicleOperator) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    // Validate capacity is a valid number
    const capacity = parseInt(newVehicleCapacity);
    if (isNaN(capacity) || capacity <= 0) {
      Alert.alert('Error', 'Please enter a valid capacity (positive number)');
      return;
    }

    // Check if driver already has a vehicle assigned
    if (newVehicleDriver) {
      const { data: existingVehicle } = await supabase
        .from('vehicles')
        .select('id, plate_number')
        .eq('driver_id', newVehicleDriver)
        .eq('is_visible', true)
        .single();

      if (existingVehicle) {
        Alert.alert(
          'Driver Already Assigned',
          `This driver is already assigned to vehicle ${existingVehicle.plate_number}. A driver can only have one vehicle at a time.`,
          [{ text: 'OK' }]
        );
        return;
      }
    }

    setLoading(true);
    try {
      console.log('Creating vehicle with data:', {
        plate_number: newVehiclePlate,
        body_number: newVehicleBodyNumber || null,
        capacity: capacity,
        operator_id: newVehicleOperator,
        driver_id: newVehicleDriver || null,
        status: 'available',
        is_visible: true,
      });

      const { error } = await supabase
        .from('vehicles')
        .insert({
          plate_number: newVehiclePlate.trim(),
          body_number: newVehicleBodyNumber?.trim() || null,
          capacity: capacity,
          operator_id: newVehicleOperator,
          driver_id: newVehicleDriver || null,
          status: 'available',
          is_visible: true,
        });

      if (error) {
        console.error('Error creating vehicle:', error);
        const errorMessage = error.message || 'Failed to create vehicle';
        Alert.alert('Error', errorMessage);
        return;
      }

      Alert.alert('Success', 'Vehicle created successfully');
      setShowAddVehicle(false);
      setNewVehiclePlate('');
      setNewVehicleBodyNumber('');
      setNewVehicleCapacity('');
      setNewVehicleOperator('');
      setNewVehicleDriver('');
      await loadVehicles();
    } catch (error) {
      console.error('Error creating vehicle:', error);
      Alert.alert('Error', 'Failed to create vehicle');
    } finally {
      setLoading(false);
    }
  };

  const editVehicle = async () => {
    // Validate required fields
    if (!selectedVehicle) {
      Alert.alert('Error', 'No vehicle selected');
      return;
    }
    
    if (!editVehiclePlate?.trim()) {
      Alert.alert('Error', 'Plate number is required');
      return;
    }
    
    if (!editVehicleCapacity?.trim()) {
      Alert.alert('Error', 'Capacity is required');
      return;
    }
    
    const capacity = parseInt(editVehicleCapacity);
    if (isNaN(capacity) || capacity <= 0) {
      Alert.alert('Error', 'Please enter a valid capacity (positive number)');
      return;
    }
    
    if (!editVehicleOperator?.trim()) {
      Alert.alert('Error', 'Operator selection is required');
      return;
    }

    // Check if driver already has a vehicle assigned (excluding current vehicle)
    if (editVehicleDriver && editVehicleDriver !== selectedVehicle.driver_id) {
      const { data: existingVehicle } = await supabase
        .from('vehicles')
        .select('id, plate_number')
        .eq('driver_id', editVehicleDriver)
        .eq('is_visible', true)
        .neq('id', selectedVehicle.id) // Exclude current vehicle
        .single();

      if (existingVehicle) {
        Alert.alert(
          'Driver Already Assigned',
          `This driver is already assigned to vehicle ${existingVehicle.plate_number}. A driver can only have one vehicle at a time.`,
          [{ text: 'OK' }]
        );
        return;
      }
    }

    console.log('🚀 Updating vehicle with data:', {
      id: selectedVehicle.id,
      plate_number: editVehiclePlate,
      capacity: parseInt(editVehicleCapacity),
      status: editVehicleStatus,
      is_visible: editVehicleVisible,
      operator_id: editVehicleOperator,
      driver_id: editVehicleDriver || null,
    });

    setLoading(true);
    try {
      const updateData = {
        plate_number: editVehiclePlate,
        body_number: editVehicleBodyNumber || null,
        capacity: parseInt(editVehicleCapacity),
        status: editVehicleStatus,
        is_visible: editVehicleVisible,
        operator_id: editVehicleOperator,
        driver_id: editVehicleDriver || null,
      };

      console.log('📤 Sending update data:', updateData);

      const { data, error } = await supabase
        .from('vehicles')
        .update(updateData)
        .eq('id', selectedVehicle.id)
        .select();

      if (error) {
        console.error('❌ Error updating vehicle:', error);
        Alert.alert('Error', `Failed to update vehicle: ${error.message}`);
        return;
      }

      console.log('✅ Vehicle updated successfully:', data);
      Alert.alert('Success', 'Vehicle updated successfully');
      setShowEditVehicle(false);
      setSelectedVehicle(null);
      setEditVehiclePlate('');
      setEditVehicleBodyNumber('');
      setEditVehicleCapacity('');
      setEditVehicleOperator('');
      setEditVehicleDriver('');
      await loadVehicles();
    } catch (error) {
      console.error('💥 Unexpected error updating vehicle:', error);
      Alert.alert('Error', `Failed to update vehicle: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const banVehicle = async (vehicle: Vehicle) => {
    Alert.alert(
      'Ban Vehicle',
      `Are you sure you want to ban vehicle ${vehicle.plate_number}? It will be marked as inactive and cannot be used.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ban',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('vehicles')
                .update({ is_visible: false })
                .eq('id', vehicle.id);

              if (error) {
                console.error('Error banning vehicle:', error);
                Alert.alert('Error', 'Failed to ban vehicle');
                return;
              }

              Alert.alert('Success', 'Vehicle banned successfully');
              await loadVehicles();
            } catch (error) {
              console.error('Error banning vehicle:', error);
              Alert.alert('Error', 'Failed to ban vehicle');
            }
          },
        },
      ]
    );
  };

  const unbanVehicle = async (vehicle: Vehicle) => {
    Alert.alert(
      'Unban Vehicle',
      `Are you sure you want to unban vehicle ${vehicle.plate_number}? It will be available for use again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unban',
          style: 'default',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('vehicles')
                .update({ is_visible: true })
                .eq('id', vehicle.id);

              if (error) {
                console.error('Error unbanning vehicle:', error);
                Alert.alert('Error', 'Failed to unban vehicle');
                return;
              }

              Alert.alert('Success', 'Vehicle unbanned successfully');
              await loadVehicles();
            } catch (error) {
              console.error('Error unbanning vehicle:', error);
              Alert.alert('Error', 'Failed to unban vehicle');
            }
          },
        },
      ]
    );
  };

  const deleteVehicle = async (vehicle: Vehicle) => {
    Alert.alert(
      'Delete Vehicle',
      `⚠️ WARNING: This will permanently delete vehicle ${vehicle.plate_number} and all associated data.\n\nThis action cannot be undone!\n\nAre you absolutely sure?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              // First check if vehicle has active trips
              const { count: activeTripsCount } = await supabase
                .from('trips')
                .select('*', { count: 'exact', head: true })
                .eq('vehicle_id', vehicle.id)
                .eq('status', 'active');

              if (activeTripsCount > 0) {
                Alert.alert(
                  'Cannot Delete Vehicle',
                  `This vehicle has ${activeTripsCount} active trip(s). Please complete or cancel the trips first.`,
                  [{ text: 'OK' }]
                );
                return;
              }

              // Check if vehicle has any trips (completed or cancelled)
              const { count: allTripsCount } = await supabase
                .from('trips')
                .select('*', { count: 'exact', head: true })
                .eq('vehicle_id', vehicle.id);

              if (allTripsCount > 0) {
                Alert.alert(
                  'Vehicle Has Trip History',
                  `This vehicle has ${allTripsCount} trip(s) in the system. Deleting it will permanently remove:\n\n• All trip records\n• All passenger trip records\n• All location data\n• The vehicle record\n\nThis action cannot be undone!\n\nDo you want to continue?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete Anyway',
                      style: 'destructive',
                      onPress: async () => {
                        await performVehicleDeletionWithTripCleanup(vehicle);
                      }
                    }
                  ]
                );
                return;
              }

              await performVehicleDeletion(vehicle);
            } catch (error) {
              console.error('Error deleting vehicle:', error);
              Alert.alert('Error', 'Failed to delete vehicle');
            }
          },
        },
      ]
    );
  };

  const performVehicleDeletion = async (vehicle: Vehicle) => {
    try {
      // Delete the vehicle
      const { error } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', vehicle.id);

      if (error) {
        console.error('Error deleting vehicle:', error);
        Alert.alert('Error', 'Failed to delete vehicle');
        return;
      }

      Alert.alert('Success', 'Vehicle deleted permanently');
      await loadVehicles();
    } catch (error) {
      console.error('Error deleting vehicle:', error);
      Alert.alert('Error', 'Failed to delete vehicle');
    }
  };

  const performVehicleDeletionWithTripCleanup = async (vehicle: Vehicle) => {
    try {
      console.log('🗑️ Starting vehicle deletion with trip cleanup for:', vehicle.plate_number);
      
      // Step 1: Delete all passenger_trips associated with trips of this vehicle
      const { data: trips } = await supabase
        .from('trips')
        .select('id')
        .eq('vehicle_id', vehicle.id);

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
          .eq('vehicle_id', vehicle.id);

        if (tripsError) {
          console.error('Error deleting trips:', tripsError);
          Alert.alert('Error', 'Failed to delete associated trips');
          return;
        }

        console.log('✅ Successfully cleaned up trips and related data');
      }

      // Step 2: Delete the vehicle
      const { error: vehicleError } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', vehicle.id);

      if (vehicleError) {
        console.error('Error deleting vehicle:', vehicleError);
        Alert.alert('Error', 'Failed to delete vehicle');
        return;
      }

      console.log('✅ Vehicle deleted successfully');
      Alert.alert('Success', 'Vehicle and all associated data deleted permanently');
      await loadVehicles();
    } catch (error) {
      console.error('Error deleting vehicle with cleanup:', error);
      Alert.alert('Error', 'Failed to delete vehicle');
    }
  };

  const openEditVehicle = (vehicle: Vehicle) => {
    console.log('🔍 Opening edit vehicle:', vehicle);
    console.log('🔍 Vehicle data:', {
      id: vehicle.id,
      plate_number: vehicle.plate_number,
      capacity: vehicle.capacity,
      status: vehicle.status,
      is_visible: vehicle.is_visible,
      operator_id: vehicle.operator_id,
      driver_id: vehicle.driver_id,
    });
    
    setSelectedVehicle(vehicle);
    setEditVehiclePlate(vehicle.plate_number);
    setEditVehicleBodyNumber(vehicle.body_number || '');
    setEditVehicleCapacity(vehicle.capacity.toString());
    setEditVehicleStatus(vehicle.status);
    setEditVehicleVisible(Boolean(vehicle.is_visible));
    setEditVehicleOperator(vehicle.operator_id);
    setEditVehicleDriver(vehicle.driver_id || '');
    setShowEditVehicle(true);
    
    console.log('🔍 Form populated with:', {
      plate: vehicle.plate_number,
      capacity: vehicle.capacity.toString(),
      status: vehicle.status,
      visible: vehicle.is_visible,
      operator: vehicle.operator_id,
      driver: vehicle.driver_id || '',
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getFilteredVehicles = () => {
    let filtered = vehicles;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(vehicle =>
        vehicle.plate_number.toLowerCase().includes(query) ||
        vehicle.body_number?.toLowerCase().includes(query) ||
        vehicle.operator_name?.toLowerCase().includes(query) ||
        vehicle.driver_name?.toLowerCase().includes(query) ||
        vehicle.id.toLowerCase().includes(query)
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(vehicle => {
        const isVisible = Boolean(vehicle.is_visible);
        if (statusFilter === 'available') return vehicle.status === 'available' && isVisible;
        if (statusFilter === 'in_use') return vehicle.status === 'in_use' && isVisible;
        if (statusFilter === 'maintenance') return vehicle.status === 'maintenance' && isVisible;
        if (statusFilter === 'banned') return !isVisible;
        return true;
      });
    }

    return filtered;
  };

  const renderVehicle = (vehicle: Vehicle) => (
    <Card key={vehicle.id} style={styles.vehicleCard} padding="medium">
      <View style={styles.vehicleHeader}>
        <View style={styles.vehicleInfo}>
          <View style={styles.vehicleNameRow}>
            <Title2 style={styles.vehiclePlate}>{vehicle.plate_number}</Title2>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor(vehicle.status, Boolean(vehicle.is_visible)) }]} />
          </View>
          {vehicle.body_number && (
            <BodyText style={styles.vehicleBodyNumber}>Body: {vehicle.body_number}</BodyText>
          )}
          <BodyText style={styles.vehicleCapacity}>Capacity: {vehicle.capacity} passengers</BodyText>
          <BodyText style={styles.vehicleOperator}>Operator: {vehicle.operator_name}</BodyText>
          <BodyText style={styles.vehicleDriver}>Driver: {vehicle.driver_name}</BodyText>
        </View>
        
        <View style={styles.vehicleActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => openEditVehicle(vehicle)}
          >
            <Ionicons name="pencil-sharp" size={16} color={colors.primary} />
          </TouchableOpacity>
          {Boolean(vehicle.is_visible) ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => banVehicle(vehicle)}
            >
              <Ionicons name="ban-sharp" size={16} color={colors.error} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionButton, styles.unbanButton]}
              onPress={() => unbanVehicle(vehicle)}
            >
              <Ionicons name="checkmark-circle-sharp" size={16} color={colors.success} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionButton, styles.permanentDeleteButton]}
            onPress={() => deleteVehicle(vehicle)}
          >
            <Ionicons name="trash-sharp" size={16} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.vehicleStats}>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Status</BodyText>
          <BodyText style={[styles.statValue, { color: getStatusColor(vehicle.status, Boolean(vehicle.is_visible)) }]}>
            {Boolean(vehicle.is_visible) ? vehicle.status.charAt(0).toUpperCase() + vehicle.status.slice(1) : 'Banned'}
          </BodyText>
        </View>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Added</BodyText>
          <BodyText style={styles.statValue}>{formatDate(vehicle.created_at)}</BodyText>
        </View>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Visibility</BodyText>
          <BodyText style={[styles.statValue, { color: Boolean(vehicle.is_visible) ? colors.success : colors.error }]}>
            {Boolean(vehicle.is_visible) ? 'Visible' : 'Hidden'}
          </BodyText>
        </View>
      </View>
    </Card>
  );

  const getStatusColor = (status: string, isVisible: boolean) => {
    if (!isVisible) return colors.error;
    switch (status) {
      case 'available': return colors.success;
      case 'in_use': return colors.warning;
      case 'maintenance': return colors.error;
      default: return colors.gray500;
    }
  };

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <View style={styles.searchBar}>
        <Ionicons name="search-sharp" size={20} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search vehicles by plate number, operator, or driver..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle-sharp" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderFilterBar = () => (
    <View style={styles.filterContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'all' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('all')}
          >
            <BodyText style={[styles.filterText, statusFilter === 'all' ? styles.activeFilterText : null]}>
              All ({vehicles.length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'available' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('available')}
          >
            <BodyText style={[styles.filterText, statusFilter === 'available' ? styles.activeFilterText : null]}>
              Available ({vehicles.filter(v => v.status === 'available' && Boolean(v.is_visible)).length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'in_use' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('in_use')}
          >
            <BodyText style={[styles.filterText, statusFilter === 'in_use' ? styles.activeFilterText : null]}>
              In Use ({vehicles.filter(v => v.status === 'in_use' && Boolean(v.is_visible)).length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'maintenance' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('maintenance')}
          >
            <BodyText style={[styles.filterText, statusFilter === 'maintenance' ? styles.activeFilterText : null]}>
              Maintenance ({vehicles.filter(v => v.status === 'maintenance' && Boolean(v.is_visible)).length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'banned' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('banned')}
          >
            <BodyText style={[styles.filterText, statusFilter === 'banned' ? styles.activeFilterText : null]}>
              Banned ({vehicles.filter(v => !Boolean(v.is_visible)).length})
            </BodyText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );

  const renderAddVehicleForm = () => (
    <Card style={styles.formCard} padding="medium">
      <View style={styles.formHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setShowAddVehicle(false)}
        >
          <Ionicons name="arrow-back-sharp" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Title2 style={styles.formTitle}>Add New Vehicle</Title2>
      </View>
      
      <Input
        label="Plate Number"
        value={newVehiclePlate}
        onChangeText={setNewVehiclePlate}
        placeholder="Enter vehicle plate number"
        required
      />
      
      <Input
        label="Body Number"
        value={newVehicleBodyNumber}
        onChangeText={setNewVehicleBodyNumber}
        placeholder="Enter vehicle body number (optional)"
      />
      
      <Input
        label="Capacity"
        value={newVehicleCapacity}
        onChangeText={setNewVehicleCapacity}
        placeholder="Enter passenger capacity"
        keyboardType="numeric"
        required
      />
      
      <View style={styles.dropdownContainer}>
        <BodyText style={styles.dropdownLabel}>Operator *</BodyText>
        <ScrollView style={styles.dropdown} nestedScrollEnabled>
          {operators.map(operator => (
            <TouchableOpacity
              key={operator.id}
              style={[styles.dropdownItem, newVehicleOperator === operator.id && styles.selectedDropdownItem]}
              onPress={() => setNewVehicleOperator(operator.id)}
            >
              <BodyText style={[styles.dropdownText, newVehicleOperator === operator.id ? styles.selectedDropdownText : null]}>
                {operator.full_name}
              </BodyText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      
      <View style={styles.dropdownContainer}>
        <BodyText style={styles.dropdownLabel}>Driver (Optional)</BodyText>
        <ScrollView style={styles.dropdown} nestedScrollEnabled>
          <TouchableOpacity
            style={[styles.dropdownItem, newVehicleDriver === '' && styles.selectedDropdownItem]}
            onPress={() => setNewVehicleDriver('')}
          >
            <BodyText style={[styles.dropdownText, newVehicleDriver === '' ? styles.selectedDropdownText : null]}>
              No Driver
            </BodyText>
          </TouchableOpacity>
          {drivers.map(driver => {
            const isAssigned = driver.assigned_vehicle;
            return (
              <TouchableOpacity
                key={driver.id}
                style={[
                  styles.dropdownItem, 
                  newVehicleDriver === driver.id && styles.selectedDropdownItem,
                  isAssigned && styles.disabledDropdownItem
                ]}
                onPress={() => !isAssigned && setNewVehicleDriver(driver.id)}
                disabled={Boolean(isAssigned)}
              >
                <BodyText style={[
                  styles.dropdownText, 
                  newVehicleDriver === driver.id ? styles.selectedDropdownText : null,
                  isAssigned ? styles.disabledDropdownText : null
                ].filter(Boolean)}>
                  {driver.full_name} {isAssigned && `(Assigned to ${driver.assigned_vehicle})`}
                </BodyText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      
      <View style={styles.formActions}>
        <Button
          title="Create Vehicle"
          onPress={createVehicle}
          loading={loading}
          fullWidth
          style={styles.createButton}
        />
        <Button
          title="Cancel"
          onPress={() => setShowAddVehicle(false)}
          variant="tertiary"
          size="small"
          fullWidth
        />
      </View>
    </Card>
  );

  const renderEditVehicleForm = () => (
    <Card style={styles.formCard} padding="medium">
      <View style={styles.formHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setShowEditVehicle(false)}
        >
          <Ionicons name="arrow-back-sharp" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Title2 style={styles.formTitle}>Edit Vehicle</Title2>
      </View>
      
      <Input
        label="Plate Number"
        value={editVehiclePlate}
        onChangeText={setEditVehiclePlate}
        placeholder="Enter vehicle plate number"
        required
      />
      
      <Input
        label="Body Number"
        value={editVehicleBodyNumber}
        onChangeText={setEditVehicleBodyNumber}
        placeholder="Enter vehicle body number (optional)"
      />
      
      <Input
        label="Capacity"
        value={editVehicleCapacity}
        onChangeText={setEditVehicleCapacity}
        placeholder="Enter passenger capacity"
        keyboardType="numeric"
        required
      />
      
      <View style={styles.dropdownContainer}>
        <BodyText style={styles.dropdownLabel}>Status</BodyText>
        <ScrollView style={styles.dropdown} nestedScrollEnabled>
          {['available', 'in_use', 'maintenance'].map(status => (
            <TouchableOpacity
              key={status}
              style={[styles.dropdownItem, editVehicleStatus === status && styles.selectedDropdownItem]}
              onPress={() => setEditVehicleStatus(status as any)}
            >
              <BodyText style={[styles.dropdownText, editVehicleStatus === status ? styles.selectedDropdownText : null]}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </BodyText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      
      <View style={styles.dropdownContainer}>
        <BodyText style={styles.dropdownLabel}>Operator</BodyText>
        <ScrollView style={styles.dropdown} nestedScrollEnabled>
          {operators.map(operator => (
            <TouchableOpacity
              key={operator.id}
              style={[styles.dropdownItem, editVehicleOperator === operator.id && styles.selectedDropdownItem]}
              onPress={() => setEditVehicleOperator(operator.id)}
            >
              <BodyText style={[styles.dropdownText, editVehicleOperator === operator.id ? styles.selectedDropdownText : null]}>
                {operator.full_name}
              </BodyText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      
      <View style={styles.dropdownContainer}>
        <BodyText style={styles.dropdownLabel}>Driver</BodyText>
        <ScrollView style={styles.dropdown} nestedScrollEnabled>
          <TouchableOpacity
            style={[styles.dropdownItem, editVehicleDriver === '' && styles.selectedDropdownItem]}
            onPress={() => setEditVehicleDriver('')}
          >
            <BodyText style={[styles.dropdownText, editVehicleDriver === '' ? styles.selectedDropdownText : null]}>
              No Driver
            </BodyText>
          </TouchableOpacity>
          {drivers.map(driver => {
            const isAssigned = driver.assigned_vehicle && driver.id !== selectedVehicle?.driver_id;
            return (
              <TouchableOpacity
                key={driver.id}
                style={[
                  styles.dropdownItem, 
                  editVehicleDriver === driver.id && styles.selectedDropdownItem,
                  isAssigned && styles.disabledDropdownItem
                ]}
                onPress={() => !isAssigned && setEditVehicleDriver(driver.id)}
                disabled={Boolean(isAssigned)}
              >
                <BodyText style={[
                  styles.dropdownText, 
                  editVehicleDriver === driver.id ? styles.selectedDropdownText : null,
                  isAssigned ? styles.disabledDropdownText : null
                ].filter(Boolean)}>
                  {driver.full_name} {isAssigned && `(Assigned to ${driver.assigned_vehicle})`}
                </BodyText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      
      <View style={styles.toggleContainer}>
        <BodyText style={styles.toggleLabel}>Active Status</BodyText>
        <TouchableOpacity
          style={styles.toggle}
          onPress={() => setEditVehicleVisible(!editVehicleVisible)}
        >
          <View style={[styles.toggleTrack, editVehicleVisible && styles.toggleTrackActive]}>
            <View style={[styles.toggleThumb, editVehicleVisible && styles.toggleThumbActive]} />
          </View>
          <BodyText style={styles.toggleText}>
            {editVehicleVisible ? 'Active' : 'Inactive'}
          </BodyText>
        </TouchableOpacity>
      </View>
      
      <View style={styles.formActions}>
        <Button
          title="Update Vehicle"
          onPress={editVehicle}
          loading={loading}
          fullWidth
          style={styles.createButton}
        />
        <Button
          title="Cancel"
          onPress={() => setShowEditVehicle(false)}
          variant="tertiary"
          size="small"
          fullWidth
        />
      </View>
    </Card>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Title1 style={styles.title}>Vehicle Management</Title1>
        </View>
        <View style={styles.loadingContainer}>
          <BodyText>Loading vehicles...</BodyText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {showAddVehicle ? (
          renderAddVehicleForm()
        ) : showEditVehicle ? (
          renderEditVehicleForm()
         ) : (
           <>

             <View style={styles.content}>

             {/* Search Bar */}
             {renderSearchBar()}

             {/* Filter Bar */}
             {renderFilterBar()}

             <View style={styles.vehiclesList}>
               {getFilteredVehicles().length === 0 ? (
                 <View style={styles.emptyState}>
                   <BodyText textAlign="center" style={styles.emptyText}>
                     {vehicles.length === 0 
                       ? 'No vehicles found. Add your first vehicle to get started.'
                       : 'No vehicles match your search criteria.'
                     }
                   </BodyText>
                 </View>
               ) : (
                 getFilteredVehicles().map(renderVehicle)
               )}
             </View>
           </View>
           </>
         )}
      </ScrollView>
      
      {/* Floating Action Button */}
      {!showAddVehicle && !showEditVehicle && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setShowAddVehicle(true)}
        >
          <Ionicons name="add-sharp" size={24} color={colors.white} />
        </TouchableOpacity>
      )}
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
  content: {
    padding: spacing.lg,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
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
    shadowRadius: 4,
  },
  vehiclesList: {
    gap: spacing.md,
  },
  vehicleCard: {
    marginBottom: spacing.md,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  vehiclePlate: {
    color: colors.textPrimary,
    marginRight: spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  vehicleBodyNumber: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    fontStyle: 'italic',
  },
  vehicleCapacity: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  vehicleOperator: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  vehicleDriver: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  vehicleActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    padding: spacing.sm,
    borderRadius: 6,
    backgroundColor: colors.gray100,
  },
  deleteButton: {
    backgroundColor: colors.error + '20',
    borderColor: colors.error,
  },
  unbanButton: {
    backgroundColor: colors.success + '20',
    borderColor: colors.success,
  },
  permanentDeleteButton: {
    backgroundColor: colors.error + '20',
    borderColor: colors.error,
    borderWidth: 1,
  },
  vehicleStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.xs,
  },
  statValue: {
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.bold,
  },
  searchContainer: {
    marginBottom: spacing.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  filterContainer: {
    marginBottom: spacing.md,
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  filterChip: {
    backgroundColor: colors.white,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  activeFilterChip: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  activeFilterText: {
    color: colors.white,
  },
  emptyState: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.md,
  },
  formCard: {
    margin: spacing.lg,
  },
  formTitle: {
    marginBottom: spacing.lg,
  },
  input: {
    marginBottom: spacing.md,
  },
  dropdownContainer: {
    marginBottom: spacing.md,
  },
  dropdownLabel: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    marginBottom: spacing.sm,
    fontWeight: typography.fontWeight.medium,
  },
  dropdown: {
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  dropdownItem: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  selectedDropdownItem: {
    backgroundColor: colors.primary + '20',
  },
  dropdownText: {
    color: colors.textPrimary,
  },
  selectedDropdownText: {
    color: colors.primary,
    fontWeight: typography.fontWeight.bold,
  },
  disabledDropdownItem: {
    backgroundColor: colors.gray100,
    opacity: 0.6,
  },
  disabledDropdownText: {
    color: colors.gray400,
    fontStyle: 'italic',
  },
  formActions: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  createButton: {
    marginBottom: spacing.sm,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  toggleLabel: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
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
    paddingHorizontal: 2,
  },
  toggleTrackActive: {
    backgroundColor: colors.primary,
  },
  toggleThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.white,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
  toggleText: {
    marginLeft: spacing.sm,
    color: colors.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
  },
});
