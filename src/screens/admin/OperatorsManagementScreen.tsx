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

interface Operator {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  drivers_count?: number;
  vehicles_count?: number;
}

export default function OperatorsManagementScreen() {
  const { user } = useAuth();
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  
  // Form states
  const [showAddOperator, setShowAddOperator] = useState(false);
  const [showEditOperator, setShowEditOperator] = useState(false);
  const [showOperatorDetails, setShowOperatorDetails] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<Operator | null>(null);
  
  // Operator details states
  const [operatorVehicles, setOperatorVehicles] = useState<any[]>([]);
  const [operatorDrivers, setOperatorDrivers] = useState<any[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  
  // Add operator form
  const [newOperatorEmail, setNewOperatorEmail] = useState('');
  const [newOperatorName, setNewOperatorName] = useState('');
  const [newOperatorPhone, setNewOperatorPhone] = useState('');
  const [newOperatorPassword, setNewOperatorPassword] = useState('');
  
  // Edit operator form
  const [editOperatorName, setEditOperatorName] = useState('');
  const [editOperatorPhone, setEditOperatorPhone] = useState('');
  const [editOperatorVisible, setEditOperatorVisible] = useState(false);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'banned'>('all');

  useEffect(() => {
    // Test database connection first
    testDatabaseConnection().then((success) => {
      if (success) {
        console.log('✅ Database test passed, loading operators...');
        loadOperators();
      } else {
        console.log('❌ Database test failed');
      }
    });
  }, []);

  const loadOperators = async () => {
    if (isLoadingData) {
      console.log('🔄 loadOperators already in progress, skipping...');
      return;
    }
    
    console.log('🔄 loadOperators called');
    setIsLoadingData(true);
    setLoading(true);
    try {
      // First, let's try a simple query without relationships
      const { data, error } = await supabase
        .from('users')
        .select('id, email, full_name, phone, is_visible, created_at, updated_at')
        .eq('role', 'operator')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading operators:', error);
        Alert.alert('Error', `Failed to load operators: ${error.message}`);
        return;
      }

      console.log('Operators data:', data);

      // Get counts separately to avoid relationship issues
      const operatorsWithCounts = await Promise.all(
        (data || []).map(async (operator) => {
          // Get driver count
          const { count: driversCount } = await supabase
            .from('users')
            .select('*', { count: 'exact', head: true })
            .eq('role', 'driver')
            .eq('operator_id', operator.id);

          // Get vehicle count
          const { count: vehiclesCount } = await supabase
            .from('vehicles')
            .select('*', { count: 'exact', head: true })
            .eq('operator_id', operator.id);

          return {
            ...operator,
            drivers_count: driversCount || 0,
            vehicles_count: vehiclesCount || 0,
          };
        })
      );

      setOperators(operatorsWithCounts);
    } catch (error) {
      console.error('Error loading operators:', error);
      Alert.alert('Error', 'Failed to load operators');
    } finally {
      setLoading(false);
      setIsLoadingData(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadOperators();
    setRefreshing(false);
  };

  const createOperator = async () => {
    if (!newOperatorEmail || !newOperatorName || !newOperatorPassword) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      console.log('🚀 Creating operator with proper Supabase Auth flow...');
      console.log('Operator data:', {
        email: newOperatorEmail.trim(),
        full_name: newOperatorName.trim(),
        phone: newOperatorPhone?.trim() || null,
        role: 'operator'
      });
      
      // Use the session preservation function to avoid admin logout
      const { data, error } = await createUserWithSessionPreservation(
        newOperatorEmail.trim(),
        newOperatorPassword,
        'operator',
        newOperatorName.trim(),
        newOperatorPhone?.trim() || undefined
      );

      if (error) {
        console.error('❌ Error creating operator:', error);
        
        // Handle specific error cases
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (errorMessage?.includes('duplicate key') || errorMessage?.includes('unique')) {
          Alert.alert('Error', 'A user with this email already exists');
        } else if (errorMessage?.includes('User already registered')) {
          Alert.alert('Error', 'This email is already registered');
        } else {
          Alert.alert('Error', errorMessage || 'Failed to create operator account');
        }
        return;
      }

      console.log('✅ Operator created successfully:', data);
      
      Alert.alert(
        'Success', 
        `Operator account created successfully!\n\nEmail: ${newOperatorEmail}\nPassword: ${newOperatorPassword}\n\nNote: The operator can now log in directly with these credentials.`,
        [
          {
            text: 'OK',
            onPress: () => {
              // Optionally navigate to login screen or show logout option
            }
          }
        ]
      );
      
      // Reset form
      setNewOperatorEmail('');
      setNewOperatorName('');
      setNewOperatorPhone('');
      setNewOperatorPassword('');
      setShowAddOperator(false);
      
      // Reload operators with a small delay to prevent infinite loop
      setTimeout(async () => {
        await loadOperators();
      }, 500);
    } catch (error) {
      console.error('Error creating operator:', error);
      Alert.alert('Error', 'Failed to create operator account');
    } finally {
      setLoading(false);
    }
  };

  const editOperator = async () => {
    if (!selectedOperator || !editOperatorName) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({
          full_name: editOperatorName,
          phone: editOperatorPhone,
          is_visible: editOperatorVisible,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedOperator.id);

      if (error) {
        console.error('Error updating operator:', error);
        Alert.alert('Error', 'Failed to update operator');
        return;
      }

      Alert.alert('Success', 'Operator updated successfully!');
      
      // Reset form
      setSelectedOperator(null);
      setEditOperatorName('');
      setEditOperatorPhone('');
      setEditOperatorVisible(false);
      setShowEditOperator(false);
      
      // Reload operators with a small delay to prevent infinite loop
      setTimeout(async () => {
        await loadOperators();
      }, 500);
    } catch (error) {
      console.error('Error updating operator:', error);
      Alert.alert('Error', 'Failed to update operator');
    } finally {
      setLoading(false);
    }
  };

  const unbanOperator = async (operator: Operator) => {
    Alert.alert(
      'Unban Operator',
      `Are you sure you want to unban ${operator.full_name}? They will be able to access the system again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unban',
          style: 'default',
          onPress: async () => {
            try {
              // Update operator status to active (set is_visible to true)
              const { error } = await supabase
                .from('users')
                .update({ is_visible: true })
                .eq('id', operator.id);

              if (error) {
                console.error('Error unbanning operator:', error);
                Alert.alert('Error', 'Failed to unban operator');
                return;
              }

              Alert.alert('Success', 'Operator unbanned successfully');
              await loadOperators();
            } catch (error) {
              console.error('Error unbanning operator:', error);
              Alert.alert('Error', 'Failed to unban operator');
            }
          },
        },
      ]
    );
  };

  const banOperator = async (operator: Operator) => {
    Alert.alert(
      'Ban Operator',
      `Are you sure you want to ban ${operator.full_name}? They will be marked as inactive and cannot access the system.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ban',
          style: 'destructive',
          onPress: async () => {
            try {
              // Update operator status to banned (set is_visible to false)
              const { error } = await supabase
                .from('users')
                .update({ is_visible: false })
                .eq('id', operator.id);

              if (error) {
                console.error('Error banning operator:', error);
                Alert.alert('Error', 'Failed to ban operator');
                return;
              }

              Alert.alert('Success', 'Operator banned successfully');
              await loadOperators();
            } catch (error) {
              console.error('Error banning operator:', error);
              Alert.alert('Error', 'Failed to ban operator');
            }
          },
        },
      ]
    );
  };

  const deleteOperator = async (operator: Operator) => {
    Alert.alert(
      'Delete Operator',
      `⚠️ WARNING: This will permanently delete ${operator.full_name} and all associated data.\n\nThis action cannot be undone!\n\nAre you absolutely sure?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              // First check if operator has drivers or vehicles
              const { count: driversCount } = await supabase
                .from('users')
                .select('*', { count: 'exact', head: true })
                .eq('operator_id', operator.id)
                .eq('role', 'driver');

              const { count: vehiclesCount } = await supabase
                .from('vehicles')
                .select('*', { count: 'exact', head: true })
                .eq('operator_id', operator.id);

              const dCount = driversCount ?? 0;
              const vCount = vehiclesCount ?? 0;
              if (dCount > 0 || vCount > 0) {
                Alert.alert(
                  'Cannot Delete Operator',
                  `This operator has ${dCount} driver(s) and ${vCount} vehicle(s) assigned. Please reassign or delete them first.`,
                  [{ text: 'OK' }]
                );
                return;
              }

              // Delete the operator
              const { error } = await supabase
                .from('users')
                .delete()
                .eq('id', operator.id);

              if (error) {
                console.error('Error deleting operator:', error);
                Alert.alert('Error', 'Failed to delete operator');
                return;
              }

              Alert.alert('Success', 'Operator deleted permanently');
              await loadOperators();
            } catch (error) {
              console.error('Error deleting operator:', error);
              Alert.alert('Error', 'Failed to delete operator');
            }
          },
        },
      ]
    );
  };

  const openEditOperator = (operator: Operator) => {
    setSelectedOperator(operator);
    setEditOperatorName(operator.full_name);
    setEditOperatorPhone(operator.phone || '');
    setEditOperatorVisible(operator.is_visible);
    setShowEditOperator(true);
  };

  const openOperatorDetails = async (operator: Operator) => {
    setSelectedOperator(operator);
    setShowOperatorDetails(true);
    await loadOperatorDetails(operator.id);
  };

  const loadOperatorDetails = async (operatorId: string) => {
    setLoadingDetails(true);
    try {
      // Fetch vehicles for this operator
      const { data: vehicles, error: vehiclesError } = await supabase
        .from('vehicles')
        .select(`
          id,
          plate_number,
          capacity,
          status,
          is_visible,
          created_at,
          updated_at,
          driver:users!vehicles_driver_id_fkey(
            id,
            full_name,
            email
          ),
          operator:users!vehicles_operator_id_fkey(
            id,
            full_name,
            email
          )
        `)
        .eq('operator_id', operatorId)
        .order('created_at', { ascending: false });

      if (vehiclesError) {
        console.error('Error loading operator vehicles:', vehiclesError);
      } else {
        setOperatorVehicles(vehicles || []);
      }

      // Fetch drivers for this operator
      const { data: drivers, error: driversError } = await supabase
        .from('users')
        .select(`
          id,
          full_name,
          email,
          phone,
          is_visible,
          created_at,
          updated_at
        `)
        .eq('operator_id', operatorId)
        .eq('role', 'driver')
        .order('created_at', { ascending: false });

      if (driversError) {
        console.error('Error loading operator drivers:', driversError);
      } else {
        setOperatorDrivers(drivers || []);
      }
    } catch (error) {
      console.error('Error loading operator details:', error);
    } finally {
      setLoadingDetails(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getFilteredOperators = () => {
    let filtered = operators;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(operator =>
        operator.full_name.toLowerCase().includes(query) ||
        operator.email.toLowerCase().includes(query) ||
        operator.id.toLowerCase().includes(query) ||
        (operator.phone && operator.phone.toLowerCase().includes(query))
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(operator => {
        if (statusFilter === 'active') return operator.is_visible;
        if (statusFilter === 'inactive') return !operator.is_visible;
        if (statusFilter === 'banned') return !operator.is_visible;
        return true;
      });
    }

    return filtered;
  };

  const renderOperator = (operator: Operator) => (
    <Card key={operator.id} style={styles.operatorCard} padding="medium">
      <View style={styles.operatorHeader}>
        <View style={styles.operatorInfo}>
          <Title2 style={styles.operatorName}>{operator.full_name}</Title2>
          <BodyText style={styles.operatorEmail}>{operator.email}</BodyText>
          {operator.phone && (
            <BodyText style={styles.operatorPhone}>{operator.phone}</BodyText>
          )}
          <BodyText style={styles.operatorDate}>
            Joined: {formatDate(operator.created_at)}
          </BodyText>
        </View>
        <View style={styles.operatorStatus}>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: operator.is_visible ? colors.success : colors.gray400 }
          ]} />
          <BodyText style={styles.statusText}>
            {operator.is_visible ? 'Active' : 'Inactive'}
          </BodyText>
        </View>
      </View>
      
      <View style={styles.operatorStats}>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Drivers</BodyText>
          <BodyText style={styles.statValue}>{operator.drivers_count || 0}</BodyText>
        </View>
        <View style={styles.statItem}>
          <BodyText style={styles.statLabel}>Vehicles</BodyText>
          <BodyText style={styles.statValue}>{operator.vehicles_count || 0}</BodyText>
        </View>
      </View>

      <View style={styles.operatorActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => openOperatorDetails(operator)}
        >
          <Ionicons name="eye-sharp" size={16} color={colors.systemBlue} />
          <BodyText style={styles.actionButtonText}>View Details</BodyText>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => openEditOperator(operator)}
        >
          <Ionicons name="pencil-sharp" size={16} color={colors.primary} />
          <BodyText style={styles.actionButtonText}>Edit</BodyText>
        </TouchableOpacity>
        {operator.is_visible ? (
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => banOperator(operator)}
          >
            <Ionicons name="ban-sharp" size={16} color={colors.error} />
            <BodyText style={StyleSheet.flatten([styles.actionButtonText, styles.deleteButtonText])}>Ban</BodyText>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.actionButton, styles.unbanButton]}
            onPress={() => unbanOperator(operator)}
          >
            <Ionicons name="checkmark-circle-sharp" size={16} color={colors.success} />
            <BodyText style={StyleSheet.flatten([styles.actionButtonText, styles.unbanButtonText])}>Unban</BodyText>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionButton, styles.permanentDeleteButton]}
          onPress={() => deleteOperator(operator)}
        >
          <Ionicons name="trash-sharp" size={16} color={colors.error} />
          <BodyText style={StyleSheet.flatten([styles.actionButtonText, styles.permanentDeleteButtonText])}>Delete</BodyText>
        </TouchableOpacity>
      </View>
    </Card>
  );

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <View style={styles.searchBar}>
        <Ionicons name="search-sharp" size={20} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search operators by name, email, or ID..."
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
            <BodyText style={StyleSheet.flatten([styles.filterText, statusFilter === 'all' ? styles.activeFilterText : null])}>
              All ({operators.length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'active' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('active')}
          >
            <BodyText style={StyleSheet.flatten([styles.filterText, statusFilter === 'active' ? styles.activeFilterText : null])}>
              Active ({operators.filter(op => op.is_visible).length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'inactive' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('inactive')}
          >
            <BodyText style={StyleSheet.flatten([styles.filterText, statusFilter === 'inactive' ? styles.activeFilterText : null])}>
              Inactive ({operators.filter(op => !op.is_visible).length})
            </BodyText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'banned' && styles.activeFilterChip]}
            onPress={() => setStatusFilter('banned')}
          >
            <BodyText style={StyleSheet.flatten([styles.filterText, statusFilter === 'banned' ? styles.activeFilterText : null])}>
              Banned ({operators.filter(op => !op.is_visible).length})
            </BodyText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );

  const renderAddOperatorForm = () => (
    <Card style={styles.formCard} padding="medium">
      <View style={styles.formHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setShowAddOperator(false)}
        >
          <Ionicons name="arrow-back-sharp" size={24} color={colors.systemBlue} />
        </TouchableOpacity>
        <Title2 style={styles.formTitle}>Add New Operator</Title2>
      </View>
      
      <Input
        label="Full Name"
        placeholder="Enter operator's full name"
        value={newOperatorName}
        onChangeText={setNewOperatorName}
        required
      />
      
      <Input
        label="Email"
        placeholder="Enter operator's email"
        value={newOperatorEmail}
        onChangeText={setNewOperatorEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        required
      />
      
      <Input
        label="Phone Number"
        placeholder="Enter operator's phone number"
        value={newOperatorPhone}
        onChangeText={setNewOperatorPhone}
        keyboardType="phone-pad"
      />
      
      <Input
        label="Password"
        placeholder="Enter temporary password"
        value={newOperatorPassword}
        onChangeText={setNewOperatorPassword}
        secureTextEntry
        required
      />
      
      <View style={styles.formActions}>
        <Button
          title="Create Operator"
          onPress={createOperator}
          loading={loading}
          fullWidth
          style={styles.createButton}
        />
        <Button
          title="Cancel"
          onPress={() => setShowAddOperator(false)}
          variant="tertiary"
          size="small"
          fullWidth
        />
      </View>
    </Card>
  );

  const renderEditOperatorForm = () => (
    <Card style={styles.formCard} padding="medium">
      <View style={styles.formHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => setShowEditOperator(false)}
        >
          <Ionicons name="arrow-back-sharp" size={24} color={colors.systemBlue} />
        </TouchableOpacity>
        <Title2 style={styles.formTitle}>Edit Operator</Title2>
      </View>
      
      <Input
        label="Full Name"
        placeholder="Enter operator's full name"
        value={editOperatorName}
        onChangeText={setEditOperatorName}
        required
      />
      
      <Input
        label="Phone Number"
        placeholder="Enter operator's phone number"
        value={editOperatorPhone}
        onChangeText={setEditOperatorPhone}
        keyboardType="phone-pad"
      />
      
      <View style={styles.visibilityToggle}>
        <BodyText style={styles.toggleLabel}>Status</BodyText>
        <TouchableOpacity
          style={styles.toggleContainer}
          onPress={() => setEditOperatorVisible(!editOperatorVisible)}
        >
          <View style={[
            styles.toggle,
            { backgroundColor: editOperatorVisible ? colors.primary : colors.gray300 }
          ]}>
            <View style={[
              styles.toggleThumb,
              { transform: [{ translateX: editOperatorVisible ? 20 : 0 }] }
            ]} />
          </View>
          <BodyText style={styles.toggleText}>
            {editOperatorVisible ? 'Active' : 'Inactive'}
          </BodyText>
        </TouchableOpacity>
      </View>
      
      <View style={styles.formActions}>
        <Button
          title="Update Operator"
          onPress={editOperator}
          loading={loading}
          fullWidth
          style={styles.createButton}
        />
        <Button
          title="Cancel"
          onPress={() => setShowEditOperator(false)}
          variant="tertiary"
          size="small"
          fullWidth
        />
      </View>
    </Card>
  );

  const renderOperatorDetailsForm = () => {
    if (!selectedOperator) return null;

    return (
      <Card style={styles.formCard} padding="medium">
        <View style={styles.formHeader}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => setShowOperatorDetails(false)}
          >
            <Ionicons name="arrow-back-sharp" size={24} color={colors.systemBlue} />
          </TouchableOpacity>
          <Title2 style={styles.formTitle}>Operator Details</Title2>
        </View>
        
        <View style={styles.operatorDetailsContainer}>
          <View style={styles.operatorInfoSection}>
            <Title2 style={styles.sectionTitle}>Operator Information</Title2>
            <View style={styles.detailRow}>
              <BodyText style={styles.detailLabel}>Full Name:</BodyText>
              <BodyText style={styles.detailValue}>{selectedOperator.full_name}</BodyText>
            </View>
            <View style={styles.detailRow}>
              <BodyText style={styles.detailLabel}>Email:</BodyText>
              <BodyText style={styles.detailValue}>{selectedOperator.email}</BodyText>
            </View>
            <View style={styles.detailRow}>
              <BodyText style={styles.detailLabel}>Phone:</BodyText>
              <BodyText style={styles.detailValue}>{selectedOperator.phone || 'Not provided'}</BodyText>
            </View>
            <View style={styles.detailRow}>
              <BodyText style={styles.detailLabel}>Status:</BodyText>
              <View style={styles.statusContainer}>
                <View style={[
                  styles.statusIndicator,
                  { backgroundColor: selectedOperator.is_visible ? colors.success : colors.gray400 }
                ]} />
                <BodyText style={styles.detailValue}>
                  {selectedOperator.is_visible ? 'Active' : 'Inactive'}
                </BodyText>
              </View>
            </View>
            <View style={styles.detailRow}>
              <BodyText style={styles.detailLabel}>Joined:</BodyText>
              <BodyText style={styles.detailValue}>{formatDate(selectedOperator.created_at)}</BodyText>
            </View>
          </View>

          <View style={styles.vehiclesSection}>
            <Title2 style={styles.sectionTitle}>Vehicles ({operatorVehicles.length})</Title2>
            {loadingDetails ? (
              <View style={styles.loadingContainer}>
                <BodyText style={styles.loadingText}>Loading vehicles...</BodyText>
              </View>
            ) : operatorVehicles.length > 0 ? (
              <View style={styles.itemsList}>
                {operatorVehicles.map((vehicle) => (
                  <View key={vehicle.id} style={styles.simpleItemCard}>
                    <BodyText style={styles.simpleItemTitle}>{vehicle.plate_number}</BodyText>
                    {vehicle.driver && (
                      <BodyText style={styles.simpleItemSubtitle}>
                        Driver: {vehicle.driver.full_name}
                      </BodyText>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyVehicles}>
                <Ionicons name="car-sharp" size={48} color={colors.gray400} />
                <BodyText style={styles.emptyVehiclesText}>No vehicles assigned</BodyText>
                <BodyText style={styles.emptyVehiclesSubtext}>
                  This operator doesn't have any vehicles assigned yet.
                </BodyText>
              </View>
            )}
          </View>

          <View style={styles.driversSection}>
            <Title2 style={styles.sectionTitle}>Drivers ({operatorDrivers.length})</Title2>
            {loadingDetails ? (
              <View style={styles.loadingContainer}>
                <BodyText style={styles.loadingText}>Loading drivers...</BodyText>
              </View>
            ) : operatorDrivers.length > 0 ? (
              <View style={styles.itemsList}>
                {operatorDrivers.map((driver) => (
                  <View key={driver.id} style={styles.simpleItemCard}>
                    <BodyText style={styles.simpleItemTitle}>{driver.full_name}</BodyText>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyDrivers}>
                <Ionicons name="person-sharp" size={48} color={colors.gray400} />
                <BodyText style={styles.emptyDriversText}>No drivers assigned</BodyText>
                <BodyText style={styles.emptyDriversSubtext}>
                  This operator doesn't have any drivers assigned yet.
                </BodyText>
              </View>
            )}
          </View>
        </View>
        
        <View style={styles.formActions}>
          <Button
            title="Close"
            onPress={() => setShowOperatorDetails(false)}
            variant="tertiary"
            fullWidth
          />
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {showAddOperator ? (
          renderAddOperatorForm()
        ) : showEditOperator ? (
          renderEditOperatorForm()
        ) : showOperatorDetails ? (
          renderOperatorDetailsForm()
        ) : (
           <>

             <View style={styles.content}>

             {/* Search Bar */}
             {renderSearchBar()}

             {/* Filter Bar */}
             {renderFilterBar()}

             <View style={styles.operatorsList}>
               {getFilteredOperators().length === 0 ? (
                 <View style={styles.emptyState}>
                   <BodyText textAlign="center" style={styles.emptyText}>
                     {operators.length === 0 
                       ? 'No operators found. Add your first operator to get started.'
                       : 'No operators match your search criteria.'
                     }
                   </BodyText>
                 </View>
               ) : (
                 getFilteredOperators().map(renderOperator)
               )}
             </View>
           </View>
           </>
         )}
      </ScrollView>
      
      {/* Floating Action Button */}
      {!showAddOperator && !showEditOperator && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setShowAddOperator(true)}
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
  operatorsList: {
    gap: spacing.md,
  },
  operatorCard: {
    marginBottom: spacing.md,
  },
  operatorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  operatorInfo: {
    flex: 1,
  },
  operatorName: {
    marginBottom: spacing.xs,
    color: colors.textPrimary,
  },
  operatorEmail: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  operatorPhone: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  operatorDate: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  operatorStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  statusText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  operatorStats: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.md,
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
  operatorActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  actionButtonText: {
    marginLeft: spacing.xs,
    color: colors.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
  },
  deleteButton: {
    borderColor: colors.error,
  },
  deleteButtonText: {
    color: colors.error,
  },
  unbanButton: {
    backgroundColor: colors.success + '20',
    borderColor: colors.success,
  },
  unbanButtonText: {
    color: colors.success,
  },
  permanentDeleteButton: {
    backgroundColor: colors.error + '20',
    borderColor: colors.error,
    borderWidth: 1,
  },
  permanentDeleteButtonText: {
    color: colors.error,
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
  formActions: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  createButton: {
    marginBottom: spacing.sm,
  },
  visibilityToggle: {
    marginTop: spacing.md,
  },
  toggleLabel: {
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    fontWeight: typography.fontWeight.medium,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    paddingHorizontal: 2,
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
  toggleText: {
    marginLeft: spacing.sm,
    color: colors.textSecondary,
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
  formTitle: {
    color: colors.textPrimary,
    flex: 1,
  },
  operatorDetailsContainer: {
    marginTop: spacing.md,
  },
  operatorInfoSection: {
    marginBottom: spacing.xl,
  },
  vehiclesSection: {
    marginBottom: spacing.xl,
  },
  driversSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    color: colors.textPrimary,
    marginBottom: spacing.md,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.gray2,
  },
  detailLabel: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
  },
  detailValue: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    flex: 1,
    textAlign: 'right',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
  },
  vehiclesList: {
    backgroundColor: colors.gray1,
    borderRadius: borderRadiusTheme.md,
    padding: spacing.md,
  },
  vehiclesNote: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.lineHeight.md,
  },
  emptyVehicles: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    backgroundColor: colors.gray1,
    borderRadius: borderRadiusTheme.md,
  },
  emptyVehiclesText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
    marginTop: spacing.sm,
  },
  emptyVehiclesSubtext: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  driversList: {
    backgroundColor: colors.gray1,
    borderRadius: borderRadiusTheme.md,
    padding: spacing.md,
  },
  driversNote: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.lineHeight.md,
  },
  emptyDrivers: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    backgroundColor: colors.gray1,
    borderRadius: borderRadiusTheme.md,
  },
  emptyDriversText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
    marginTop: spacing.sm,
  },
  emptyDriversSubtext: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.md,
  },
  itemsList: {
    gap: spacing.sm,
  },
  itemCard: {
    backgroundColor: colors.gray1,
    borderRadius: borderRadiusTheme.md,
    padding: spacing.md,
    borderWidth: 0.5,
    borderColor: colors.gray2,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  itemSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.xs,
  },
  itemStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemDetails: {
    borderTopWidth: 0.5,
    borderTopColor: colors.gray2,
    paddingTop: spacing.sm,
  },
  itemDetail: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.xs,
  },
  itemDetailValue: {
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
  },
  simpleItemCard: {
    backgroundColor: colors.gray1,
    borderRadius: borderRadiusTheme.sm,
    padding: spacing.sm,
    borderWidth: 0.5,
    borderColor: colors.gray2,
  },
  simpleItemTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
  },
  simpleItemSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginTop: spacing.xs,
  },
});
