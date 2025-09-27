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
import { createUserWithSessionPreservation, supabase } from '../../api/supabase';
import { BodyText, Button, Card, Input, Title2 } from '../../components/ui';
import { borderRadius as borderRadiusTheme, colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';
import { testDatabaseConnection } from '../../utils/testDatabase';

interface Driver {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  is_visible: boolean;
  created_at: string;
  operator_id?: string;
  operator_name?: string;
  vehicles_count?: number;
}

export default function DriversManagementScreen() {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Add driver form
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [newDriverEmail, setNewDriverEmail] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newDriverPassword, setNewDriverPassword] = useState('');
  const [newDriverOperatorId, setNewDriverOperatorId] = useState<string>('');
  
  // Edit driver form
  const [editDriverName, setEditDriverName] = useState('');
  const [editDriverPhone, setEditDriverPhone] = useState('');
  const [editDriverVisible, setEditDriverVisible] = useState(false);
  const [editDriverOperatorId, setEditDriverOperatorId] = useState<string>('');
  const [showEditDriver, setShowEditDriver] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);

  // Operators list for dropdown
  const [operators, setOperators] = useState<Array<{id: string, full_name: string}>>([]);

  // Dropdown state
  const [showOperatorDropdown, setShowOperatorDropdown] = useState(false);
  const [showEditOperatorDropdown, setShowEditOperatorDropdown] = useState(false);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'banned'>('all');

  useEffect(() => {
    let isMounted = true;
    
    // Test database connection first
    testDatabaseConnection().then((success) => {
      if (success && isMounted) {
        console.log('✅ Database test passed, loading drivers...');
        loadDrivers();
        loadOperators();
      } else if (!success) {
        console.log('❌ Database test failed');
      }
    });
    
    return () => {
      isMounted = false;
    };
  }, []);

  // Debug effect to log operators when they change
  useEffect(() => {
    console.log('Operators state updated:', operators);
  }, [operators]);

  // Close dropdowns when forms are closed
  useEffect(() => {
    if (!showAddDriver) {
      setShowOperatorDropdown(false);
    }
    if (!showEditDriver) {
      setShowEditOperatorDropdown(false);
    }
  }, [showAddDriver, showEditDriver]);

  const loadDrivers = async () => {
    if (isLoadingData) {
      console.log('🔄 loadDrivers already in progress, skipping...');
      return;
    }
    
    console.log('🔄 loadDrivers called');
    setIsLoadingData(true);
    setLoading(true);
    try {
      // First, let's try a simple query without relationships
      const { data, error } = await supabase
        .from('users')
        .select('id, email, full_name, phone, is_visible, created_at, updated_at, operator_id')
        .eq('role', 'driver')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading drivers:', error);
        Alert.alert('Error', `Failed to load drivers: ${error.message}`);
        return;
      }

      console.log('Drivers data:', data);

      // Get operator names and vehicle counts separately
      const driversWithDetails = await Promise.all(
        (data || []).map(async (driver) => {
          let operatorName = 'No Operator';
          let vehiclesCount = 0;

          // Get operator name if driver has operator_id
          if (driver.operator_id) {
            const { data: operatorData } = await supabase
              .from('users')
              .select('full_name')
              .eq('id', driver.operator_id)
              .single();
            
            operatorName = operatorData?.full_name || 'Unknown Operator';
          }

          // Get vehicle count
          const { count } = await supabase
            .from('vehicles')
            .select('*', { count: 'exact', head: true })
            .eq('driver_id', driver.id);

          vehiclesCount = count || 0;

          return {
            ...driver,
            operator_name: operatorName,
            vehicles_count: vehiclesCount,
          };
        })
      );

      setDrivers(driversWithDetails);
    } catch (error) {
      console.error('Error loading drivers:', error);
      Alert.alert('Error', 'Failed to load drivers');
    } finally {
      setLoading(false);
      setIsLoadingData(false);
    }
  };

  const loadOperators = async () => {
    try {
      console.log('🔄 loadOperators called');
      console.log('🔍 Loading operators with role = "operator"...');
      
      // Query only users with role = 'operator' and is_visible = true
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name, email, is_visible')
        .eq('role', 'operator')
        .eq('is_visible', true)
        .order('full_name', { ascending: true });

      if (error) {
        console.error('❌ Error loading operators:', error);
        return;
      }

      console.log('✅ Active operators loaded:', data);
      
      // Set operators - only those with role = 'operator' and is_visible = true
      setOperators(data || []);
      
      // If no operators found, show a message
      if (!data || data.length === 0) {
        console.log('⚠️ No active operators found. Please create operators first.');
      }
    } catch (error) {
      console.error('💥 Error loading operators:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadDrivers(), loadOperators()]);
    setRefreshing(false);
  };

  // Form validation function
  const validateDriverForm = () => {
    const errors: string[] = [];

    // Required field validation
    if (!newDriverEmail?.trim()) {
      errors.push('Email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newDriverEmail)) {
      errors.push('Please enter a valid email address');
    }

    if (!newDriverPassword?.trim()) {
      errors.push('Password is required');
    } else if (newDriverPassword.length < 6) {
      errors.push('Password must be at least 6 characters long');
    }

    if (!newDriverName?.trim()) {
      errors.push('Full name is required');
    }

    if (!newDriverOperatorId?.trim()) {
      errors.push('Operator selection is required');
    }

    return errors;
  };

  const createDriver = async () => {
    // Validate form fields
    const validationErrors = validateDriverForm();
    if (validationErrors.length > 0) {
      Alert.alert('Validation Error', validationErrors.join('\n'));
      return;
    }

    setLoading(true);
    try {
      console.log('🚀 Creating driver with Supabase Auth...');
      console.log('Driver data:', {
        email: newDriverEmail.trim(),
        password: newDriverPassword,
        full_name: newDriverName.trim(),
        phone: newDriverPhone?.trim() || null,
        operator_id: newDriverOperatorId,
        role: 'driver'
      });
      
      // First, check if a user with this email already exists
      const { data: existingUser, error: checkError } = await supabase
        .from('users')
        .select('id, email, role')
        .eq('email', newDriverEmail.trim())
        .single();

      if (existingUser) {
        Alert.alert('Error', 'A user with this email already exists');
        return;
      }

      // Verify the operator exists and is valid
      const { data: operatorData, error: operatorError } = await supabase
        .from('users')
        .select('id, full_name, role')
        .eq('id', newDriverOperatorId)
        .eq('role', 'operator')
        .single();

      if (operatorError || !operatorData) {
        console.error('❌ Invalid operator selected:', operatorError);
        Alert.alert('Error', 'Selected operator does not exist or is not valid');
        return;
      }

      console.log('✅ Valid operator found:', operatorData);

      // Use the session preservation function to maintain admin session
      const { data, error } = await createUserWithSessionPreservation(
        newDriverEmail.trim(),
        newDriverPassword,
        'driver',
        newDriverName.trim(),
        newDriverPhone?.trim() || undefined,
        newDriverOperatorId
      );

      if (error) throw error;

      console.log('✅ Driver created successfully:', data);
      
      Alert.alert(
        'Driver Created Successfully!',
        `Driver account created for ${newDriverName}.\n\nLogin Credentials:\n• Email: ${newDriverEmail}\n• Password: ${newDriverPassword}\n\nDriver can now sign in directly!`,
        [
          {
            text: 'OK',
            onPress: () => {
              // Reset form and reload drivers with a small delay
              setNewDriverName('');
              setNewDriverEmail('');
              setNewDriverPhone('');
              setNewDriverPassword('');
              setNewDriverOperatorId('');
              setTimeout(() => {
                loadDrivers();
              }, 100);
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error creating driver:', error);
      Alert.alert('Error', `Failed to create driver: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const editDriver = async () => {
    if (!selectedDriver || !editDriverName) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({
          full_name: editDriverName,
          phone: editDriverPhone || null,
          operator_id: editDriverOperatorId || null,
          is_visible: editDriverVisible,
        })
        .eq('id', selectedDriver.id);

      if (error) {
        console.error('Error updating driver:', error);
        Alert.alert('Error', 'Failed to update driver');
        return;
      }

      Alert.alert('Success', 'Driver updated successfully');
      setShowEditDriver(false);
      setSelectedDriver(null);
      await loadDrivers();
    } catch (error) {
      console.error('Error updating driver:', error);
      Alert.alert('Error', 'Failed to update driver');
    } finally {
      setLoading(false);
    }
  };

  const unbanDriver = async (driver: Driver) => {
    Alert.alert(
      'Unban Driver',
      `Are you sure you want to unban ${driver.full_name}? They will be able to access the system again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unban',
          style: 'default',
          onPress: async () => {
            try {
              // Update driver status to active (set is_visible to true)
              const { error } = await supabase
                .from('users')
                .update({ is_visible: true })
                .eq('id', driver.id);

              if (error) {
                console.error('Error unbanning driver:', error);
                Alert.alert('Error', 'Failed to unban driver');
                return;
              }

              Alert.alert('Success', 'Driver unbanned successfully');
              await loadDrivers();
            } catch (error) {
              console.error('Error unbanning driver:', error);
              Alert.alert('Error', 'Failed to unban driver');
            }
          },
        },
      ]
    );
  };

  const banDriver = async (driver: Driver) => {
    Alert.alert(
      'Ban Driver',
      `Are you sure you want to ban ${driver.full_name}? They will be marked as inactive and cannot access the system.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ban',
          style: 'destructive',
          onPress: async () => {
            try {
              // Update driver status to banned (set is_visible to false)
              const { error } = await supabase
                .from('users')
                .update({ is_visible: false })
                .eq('id', driver.id);

              if (error) {
                console.error('Error banning driver:', error);
                Alert.alert('Error', 'Failed to ban driver');
                return;
              }

              Alert.alert('Success', 'Driver banned successfully');
              await loadDrivers();
            } catch (error) {
              console.error('Error banning driver:', error);
              Alert.alert('Error', 'Failed to ban driver');
            }
          },
        },
      ]
    );
  };

  const deleteDriver = async (driver: Driver) => {
    Alert.alert(
      'Delete Driver',
      `⚠️ WARNING: This will permanently delete ${driver.full_name} and all associated data.\n\nThis action cannot be undone!\n\nAre you absolutely sure?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              // First check if driver has vehicles assigned
              const { count: vehiclesCount } = await supabase
                .from('vehicles')
                .select('*', { count: 'exact', head: true })
                .eq('driver_id', driver.id);

              if ((vehiclesCount ?? 0) > 0) {
                Alert.alert(
                  'Cannot Delete Driver',
                  `This driver has ${vehiclesCount} vehicle(s) assigned. Please reassign or delete the vehicles first.`,
                  [{ text: 'OK' }]
                );
                return;
              }

              // Check if driver has active trips
              const { count: activeTripsCount } = await supabase
                .from('trips')
                .select('*', { count: 'exact', head: true })
                .eq('driver_id', driver.id)
                .eq('status', 'active');

              if ((activeTripsCount ?? 0) > 0) {
                Alert.alert(
                  'Cannot Delete Driver',
                  `This driver has ${activeTripsCount} active trip(s). Please complete or cancel the trips first.`,
                  [{ text: 'OK' }]
                );
                return;
              }

              // Check if driver has any trips (completed or cancelled)
              const { count: allTripsCount } = await supabase
                .from('trips')
                .select('*', { count: 'exact', head: true })
                .eq('driver_id', driver.id);

              if ((allTripsCount ?? 0) > 0) {
                Alert.alert(
                  'Driver Has Trip History',
                  `This driver has ${allTripsCount} trip(s) in the system. Deleting them will permanently remove:\n\n• All trip records\n• All passenger trip records\n• All location data (trip and personal locations)\n• The driver record\n\nThis action cannot be undone!\n\nDo you want to continue?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete Anyway',
                      style: 'destructive',
                      onPress: async () => {
                        await performDriverDeletionWithTripCleanup(driver);
                      }
                    }
                  ]
                );
                return;
              }

              await performDriverDeletion(driver);
            } catch (error) {
              console.error('Error deleting driver:', error);
              Alert.alert('Error', 'Failed to delete driver');
            }
          },
        },
      ]
    );
  };

  const performDriverDeletion = async (driver: Driver) => {
    try {
      // First delete all location records that reference this driver
      const { error: locationsError } = await supabase
        .from('locations')
        .delete()
        .eq('user_id', driver.id);

      if (locationsError) {
        console.error('Error deleting driver locations:', locationsError);
        Alert.alert('Error', 'Failed to delete driver location records');
        return;
      }

      // Then delete the driver
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', driver.id);

      if (error) {
        console.error('Error deleting driver:', error);
        Alert.alert('Error', 'Failed to delete driver');
        return;
      }

      Alert.alert('Success', 'Driver deleted permanently');
      await loadDrivers();
    } catch (error) {
      console.error('Error deleting driver:', error);
      Alert.alert('Error', 'Failed to delete driver');
    }
  };

  const performDriverDeletionWithTripCleanup = async (driver: Driver) => {
    try {
      console.log('🗑️ Starting driver deletion with trip cleanup for:', driver.full_name);
      
      // Step 1: Delete all passenger_trips associated with trips of this driver
      const { data: trips } = await supabase
        .from('trips')
        .select('id')
        .eq('driver_id', driver.id);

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
          .eq('driver_id', driver.id);

        if (tripsError) {
          console.error('Error deleting trips:', tripsError);
          Alert.alert('Error', 'Failed to delete associated trips');
          return;
        }

        console.log('✅ Successfully cleaned up trips and related data');
      }

      // Step 2: Delete all location records that reference this driver
      const { error: allLocationsError } = await supabase
        .from('locations')
        .delete()
        .eq('user_id', driver.id);

      if (allLocationsError) {
        console.error('Error deleting driver locations:', allLocationsError);
        Alert.alert('Error', 'Failed to delete driver location records');
        return;
      }

      console.log('✅ Successfully cleaned up all driver location records');

      // Step 3: Delete the driver
      const { error: driverError } = await supabase
        .from('users')
        .delete()
        .eq('id', driver.id);

      if (driverError) {
        console.error('Error deleting driver:', driverError);
        Alert.alert('Error', 'Failed to delete driver');
        return;
      }

      console.log('✅ Driver deleted successfully');
      Alert.alert('Success', 'Driver and all associated data deleted permanently');
      await loadDrivers();
    } catch (error) {
      console.error('Error deleting driver with cleanup:', error);
      Alert.alert('Error', 'Failed to delete driver');
    }
  };

  const openEditDriver = async (driver: Driver) => {
    console.log('🔍 Opening edit driver:', driver);
    console.log('🔍 Driver operator_id:', driver.operator_id);
    console.log('🔍 Available operators:', operators);
    
    // Ensure operators are loaded before opening edit form
    if (operators.length === 0) {
      console.log('🔍 No operators loaded, loading operators first...');
      await loadOperators();
    }
    
    setSelectedDriver(driver);
    setEditDriverName(driver.full_name);
    setEditDriverPhone(driver.phone || '');
    setEditDriverOperatorId(driver.operator_id || '');
    setEditDriverVisible(driver.is_visible);
    setShowEditDriver(true);
    
    console.log('🔍 Set editDriverOperatorId to:', driver.operator_id || '');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getFilteredDrivers = () => {
    let filtered = drivers;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(driver =>
        driver.full_name.toLowerCase().includes(query) ||
        driver.email.toLowerCase().includes(query) ||
        driver.id.toLowerCase().includes(query) ||
        (driver.phone && driver.phone.toLowerCase().includes(query)) ||
        (driver.operator_name && driver.operator_name.toLowerCase().includes(query))
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(driver => {
        if (statusFilter === 'active') return driver.is_visible;
        if (statusFilter === 'inactive') return !driver.is_visible;
        if (statusFilter === 'banned') return !driver.is_visible;
        return true;
      });
    }

    return filtered;
  };

  const renderDriver = (driver: Driver) => (
    <Card key={driver.id} style={styles.driverCard} padding="medium">
      <View style={styles.driverHeader}>
        <View style={styles.driverInfo}>
          <View style={styles.driverNameRow}>
            <Title2 style={styles.driverName}>{driver.full_name}</Title2>
            <View style={[styles.statusDot, { backgroundColor: driver.is_visible ? colors.success : colors.gray400 }]} />
          </View>
          <BodyText style={styles.driverEmail}>{driver.email}</BodyText>
          {driver.phone && <BodyText style={styles.driverPhone}>{driver.phone}</BodyText>}
          <BodyText style={styles.driverOperator}>Operator: {driver.operator_name}</BodyText>
        </View>
        
        <View style={styles.driverActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => openEditDriver(driver)}
          >
            <Ionicons name="pencil-sharp" size={16} color={colors.primary} />
          </TouchableOpacity>
          {driver.is_visible ? (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => banDriver(driver)}
            >
              <Ionicons name="ban-sharp" size={16} color={colors.error} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => unbanDriver(driver)}
            >
              <Ionicons name="checkmark-circle-sharp" size={16} color={colors.success} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionButton, styles.permanentDeleteButton]}
            onPress={() => deleteDriver(driver)}
          >
            <Ionicons name="trash-sharp" size={16} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.driverStats}>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Vehicles</BodyText>
          <BodyText style={styles.statValue}>{driver.vehicles_count || 0}</BodyText>
        </View>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Joined</BodyText>
          <BodyText style={styles.statValue}>{formatDate(driver.created_at)}</BodyText>
        </View>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Status</BodyText>
          <BodyText style={[styles.statValue, { color: driver.is_visible ? colors.success : colors.gray500 }]}>
            {driver.is_visible ? 'Active' : 'Inactive'}
          </BodyText>
        </View>
      </View>
    </Card>
  );

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <View style={styles.searchBar}>
        <Ionicons name="search-sharp" size={20} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search drivers by name, email, or operator..."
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
            <BodyText style={[styles.filterText, ...(statusFilter === 'all' ? [styles.activeFilterText] : [])] as any}>
              All ({drivers.length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'active' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('active')}
          >
            <BodyText style={[styles.filterText, ...(statusFilter === 'active' ? [styles.activeFilterText] : [])] as any}>
              Active ({drivers.filter(d => d.is_visible).length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'inactive' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('inactive')}
          >
            <BodyText style={[styles.filterText, ...(statusFilter === 'inactive' ? [styles.activeFilterText] : [])] as any}>
              Inactive ({drivers.filter(d => !d.is_visible).length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'banned' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('banned')}
          >
            <BodyText style={[styles.filterText, ...(statusFilter === 'banned' ? [styles.activeFilterText] : [])] as any}>
              Banned ({drivers.filter(d => !d.is_visible).length})
            </BodyText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );

  const renderOperatorDropdown = (value: string, onValueChange: (value: string) => void, label: string, isEdit: boolean = false) => {
    const isOpen = isEdit ? showEditOperatorDropdown : showOperatorDropdown;
    const setIsOpen = isEdit ? setShowEditOperatorDropdown : setShowOperatorDropdown;
    
    console.log('🔍 Rendering dropdown with operators:', operators);
    console.log('🔍 Current value:', value);
    console.log('🔍 Is edit mode:', isEdit);
    
    // Find the selected operator
    const selectedOperator = operators.find(op => op.id === value);
    console.log('🔍 Selected operator found:', selectedOperator);
    
    // Only show operators with role = 'operator'
    const operatorOptions = operators.map(op => ({ id: op.id, name: op.full_name }));
    
    return (
      <View style={styles.inputContainer}>
        <BodyText style={styles.inputLabel}>{label}</BodyText>
        <View style={styles.dropdownContainer}>
          <TouchableOpacity
            style={[styles.dropdown, operators.length === 0 && styles.dropdownDisabled]}
            onPress={() => {
              if (operators.length === 0) {
                Alert.alert('No Operators', 'No active operators found. Please create operators first.');
                return;
              }
              console.log('Dropdown pressed, operators available:', operators);
              setIsOpen(!isOpen);
            }}
          >
            <BodyText style={[styles.dropdownText, ...(operators.length === 0 ? [styles.dropdownTextDisabled] : [])] as any}>
              {operators.length === 0 
                ? 'No operators available' 
                : selectedOperator 
                  ? selectedOperator.full_name
                  : 'Select Operator'
              }
            </BodyText>
            <Ionicons 
              name={isOpen ? "chevron-up" : "chevron-down"} 
              size={20} 
              color={operators.length === 0 ? colors.gray400 : colors.textSecondary} 
            />
          </TouchableOpacity>
          
          {/* Dropdown Options */}
          {isOpen && operators.length > 0 && (
            <View style={styles.dropdownOptions}>
              <ScrollView 
                style={styles.dropdownScrollView}
                contentContainerStyle={styles.dropdownContentContainer}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
                bounces={false}
              >
                {operatorOptions.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[
                      styles.dropdownOption,
                      value === option.id && styles.dropdownOptionSelected
                    ]}
                    onPress={() => {
                      console.log('Selected operator:', option);
                      onValueChange(option.id);
                      setIsOpen(false);
                    }}
                  >
                    <BodyText style={[
                      styles.dropdownOptionText,
                      ...(value === option.id ? [styles.dropdownOptionTextSelected] : [])
                    ] as any}>
                      {option.name}
                    </BodyText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
        {operators.length === 0 && (
          <BodyText style={styles.helpText}>
            No active operators found. Please create operators first.
          </BodyText>
        )}
      </View>
    );
  };

  const renderAddDriverForm = () => (
    <Card style={styles.formCard} padding="medium">
      <View style={styles.formHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setShowAddDriver(false)}
        >
          <Ionicons name="arrow-back-sharp" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Title2 style={styles.formTitle}>Add New Driver</Title2>
      </View>
      
      <Input
        label="Full Name *"
        value={newDriverName}
        onChangeText={setNewDriverName}
        placeholder="Enter driver's full name"
        required
      />
      
      <Input
        label="Email *"
        value={newDriverEmail}
        onChangeText={setNewDriverEmail}
        placeholder="Enter driver's email"
        keyboardType="email-address"
        autoCapitalize="none"
        required
      />
      
      <Input
        label="Phone"
        value={newDriverPhone}
        onChangeText={setNewDriverPhone}
        placeholder="Enter driver's phone number"
        keyboardType="phone-pad"
      />
      
      <Input
        label="Password *"
        value={newDriverPassword}
        onChangeText={setNewDriverPassword}
        placeholder="Enter temporary password (min 6 characters)"
        secureTextEntry
        required
      />
      
      {renderOperatorDropdown(newDriverOperatorId, setNewDriverOperatorId, "Operator *", false)}
      
      <View style={styles.formActions}>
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
          variant="tertiary"
          size="small"
          fullWidth
        />
      </View>
    </Card>
  );

  const renderEditDriverForm = () => (
    <Card style={styles.formCard} padding="medium">
      <View style={styles.formHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setShowEditDriver(false)}
        >
          <Ionicons name="arrow-back-sharp" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Title2 style={styles.formTitle}>Edit Driver</Title2>
      </View>
      
      <Input
        label="Full Name"
        value={editDriverName}
        onChangeText={setEditDriverName}
        placeholder="Enter driver's full name"
        required
      />
      
      <Input
        label="Phone"
        value={editDriverPhone}
        onChangeText={setEditDriverPhone}
        placeholder="Enter driver's phone number"
        keyboardType="phone-pad"
      />
      
      {renderOperatorDropdown(editDriverOperatorId, setEditDriverOperatorId, "Operator", true)}
      
      <View style={styles.toggleContainer}>
        <BodyText style={styles.toggleLabel}>Active Status</BodyText>
        <TouchableOpacity
          style={styles.toggle}
          onPress={() => setEditDriverVisible(!editDriverVisible)}
        >
          <View style={[styles.toggleTrack, editDriverVisible && styles.toggleTrackActive]}>
            <View style={[styles.toggleThumb, editDriverVisible && styles.toggleThumbActive]} />
          </View>
          <BodyText style={styles.toggleText}>
            {editDriverVisible ? 'Active' : 'Inactive'}
          </BodyText>
        </TouchableOpacity>
      </View>
      
      <View style={styles.formActions}>
        <Button
          title="Update Driver"
          onPress={editDriver}
          loading={loading}
          fullWidth
          style={styles.createButton}
        />
        <Button
          title="Cancel"
          onPress={() => setShowEditDriver(false)}
          variant="tertiary"
          size="small"
          fullWidth
        />
      </View>
    </Card>
  );

  if (loading && drivers.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <BodyText>Loading drivers...</BodyText>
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
        {showAddDriver ? (
          renderAddDriverForm()
        ) : showEditDriver ? (
          renderEditDriverForm()
         ) : (
           <>

             <View style={styles.content}>

             {/* Search Bar */}
             {renderSearchBar()}

             {/* Filter Bar */}
             {renderFilterBar()}

             <View style={styles.driversList}>
               {getFilteredDrivers().length === 0 ? (
                 <View style={styles.emptyState}>
                   <BodyText textAlign="center" style={styles.emptyText}>
                     {drivers.length === 0 
                       ? 'No drivers found. Add your first driver to get started.'
                       : 'No drivers match your search criteria.'
                     }
                   </BodyText>
                 </View>
               ) : (
                 getFilteredDrivers().map(renderDriver)
               )}
             </View>
           </View>
           </>
         )}
      </ScrollView>
      
      {/* Floating Action Button */}
      {!showAddDriver && !showEditDriver && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setShowAddDriver(true)}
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
  driverNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  driverName: {
    color: colors.primary,
    marginRight: spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  driverEmail: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  driverPhone: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  driverOperator: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  driverActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    padding: spacing.sm,
    borderRadius: 6,
    backgroundColor: colors.gray100,
  },
  permanentDeleteButton: {
    backgroundColor: colors.error + '20',
    borderColor: colors.error,
    borderWidth: 1,
  },
  driverStats: {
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
  inputContainer: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  dropdownContainer: {
    position: 'relative',
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: spacing.xs,
    backgroundColor: colors.white,
    minHeight: 48,
  },
  dropdownText: {
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
    flex: 1,
  },
  dropdownOptions: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray300,
    borderTopWidth: 0,
    borderBottomLeftRadius: spacing.xs,
    borderBottomRightRadius: spacing.xs,
    maxHeight: 200,
    zIndex: 1000,
    elevation: 5,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  dropdownScrollView: {
    maxHeight: 200,
    flexGrow: 0,
  },
  dropdownContentContainer: {
    flexGrow: 1,
  },
  dropdownOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  dropdownOptionSelected: {
    backgroundColor: colors.primaryLight,
  },
  dropdownOptionText: {
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  dropdownOptionTextSelected: {
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.medium,
  },
  dropdownDisabled: {
    backgroundColor: colors.gray100,
    borderColor: colors.gray200,
  },
  dropdownTextDisabled: {
    color: colors.gray400,
  },
  helpText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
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
    marginBottom: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.gray2,
  },
  backButton: {
    marginRight: spacing.md,
    padding: spacing.sm,
    borderRadius: borderRadiusTheme.sm,
  },
  formTitleHeader: {
    color: colors.textPrimary,
    flex: 1,
  },
});
