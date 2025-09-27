import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { createUserWithSessionPreservation, supabase } from '../../api/supabase';
import { BodyText, Button, Card, Heading2, Input } from '../../components/ui';
import { borderRadius, colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';

const { width } = Dimensions.get('window');

interface Driver {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  driver_status: 'available' | 'on_trip' | 'offline';
  assigned_vehicle?: string;
  current_trip?: string;
  last_seen?: string;
}

const MyDriversScreen: React.FC = () => {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.95));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'available' | 'on_trip' | 'offline'>('all');
  
  // Driver management states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    driver_status: 'offline' as 'available' | 'on_trip' | 'offline'
  });

  const loadDrivers = async () => {
    try {
      if (!user?.profile?.id) return;

      const operatorId = user.profile.id;

      // Load drivers with vehicle information
      const { data: driversData, error: driversError } = await supabase
        .from('users')
        .select(`
          id,
          full_name,
          email,
          phone,
          driver_status,
          driver_vehicles:vehicles!vehicles_driver_id_fkey (
            plate_number
          )
        `)
        .eq('operator_id', operatorId)
        .eq('role', 'driver')
        .eq('is_visible', true);

      if (driversError) {
        console.error('Error loading drivers:', driversError);
        Alert.alert('Error', 'Failed to load drivers');
        return;
      }

      // Transform data to include assigned vehicle
      const transformedDrivers = driversData?.map(driver => ({
        id: driver.id,
        full_name: driver.full_name || 'Unknown Driver',
        email: driver.email,
        phone: driver.phone,
        driver_status: driver.driver_status || 'offline',
        assigned_vehicle: driver.driver_vehicles?.[0]?.plate_number,
        current_trip: undefined, // TODO: Get current trip info
        last_seen: new Date().toISOString(), // TODO: Get actual last seen
      })) || [];

      setDrivers(transformedDrivers);
      setFilteredDrivers(transformedDrivers);
    } catch (error) {
      console.error('Error loading drivers:', error);
      Alert.alert('Error', 'Failed to load drivers');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  // Driver management functions
  const handleEditDriver = (driver: Driver) => {
    setSelectedDriver(driver);
    setEditForm({
      full_name: driver.full_name,
      email: driver.email,
      phone: driver.phone,
      password: '', // Don't show password when editing
      driver_status: driver.driver_status
    });
    setShowEditModal(true);
  };

  const handleUpdateDriver = async () => {
    if (!selectedDriver) return;

    try {
      const { error } = await supabase
        .from('users')
        .update({
          full_name: editForm.full_name,
          email: editForm.email,
          phone: editForm.phone,
          driver_status: editForm.driver_status,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedDriver.id);

      if (error) throw error;

      Alert.alert('Success', 'Driver updated successfully');
      setShowEditModal(false);
      setSelectedDriver(null);
      loadDrivers();
    } catch (error) {
      console.error('Error updating driver:', error);
      Alert.alert('Error', 'Failed to update driver');
    }
  };

  const handleDeleteDriver = (driver: Driver) => {
    Alert.alert(
      'Delete Driver',
      `Are you sure you want to delete ${driver.full_name}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('users')
                .delete()
                .eq('id', driver.id);

              if (error) throw error;

              Alert.alert('Success', 'Driver deleted successfully');
              loadDrivers();
            } catch (error) {
              console.error('Error deleting driver:', error);
              Alert.alert('Error', 'Failed to delete driver');
            }
          }
        }
      ]
    );
  };

  const handleToggleDriverStatus = async (driver: Driver) => {
    const newStatus = driver.driver_status === 'available' ? 'offline' : 'available';
    
    try {
      const { error } = await supabase
        .from('users')
        .update({
          driver_status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', driver.id);

      if (error) throw error;

      Alert.alert('Success', `Driver status updated to ${newStatus}`);
      loadDrivers();
    } catch (error) {
      console.error('Error updating driver status:', error);
      Alert.alert('Error', 'Failed to update driver status');
    }
  };

  const handleAddDriver = () => {
    setEditForm({
      full_name: '',
      email: '',
      phone: '',
      password: '', // Start with empty password - let user type their own
      driver_status: 'offline'
    });
    setSelectedDriver(null);
    setShowAddModal(true);
  };

  // Generate a temporary password for new drivers
  const generateTempPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  };

  const handleCreateDriver = async () => {
    if (!user?.profile?.id) return;

    // Validate required fields
    if (!editForm.full_name.trim() || !editForm.email.trim() || !editForm.password.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      // Use the session preservation helper function
      const { data, error } = await createUserWithSessionPreservation(
        editForm.email,
        editForm.password,
        'driver',
        editForm.full_name,
        editForm.phone,
        user.profile.id
      );

      if (error) throw error;

      // Update driver status after creation
      if (data) {
        const { error: updateError } = await supabase
          .from('users')
          .update({
            driver_status: editForm.driver_status,
            updated_at: new Date().toISOString()
          })
          .eq('email', editForm.email);

        if (updateError) {
          console.warn('Warning: Could not update driver status:', updateError);
        }
      }

      // Show success message
      Alert.alert(
        'Driver Created Successfully!',
        `Driver account created for ${editForm.full_name}.\n\nLogin Credentials:\n• Email: ${editForm.email}\n• Password: ${editForm.password}\n\nDriver can now sign in directly!`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowAddModal(false);
              loadDrivers();
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error creating driver:', error);
      Alert.alert('Error', `Failed to create driver: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Filter drivers based on search and status
  useEffect(() => {
    let filtered = drivers;

    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(driver =>
        driver.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        driver.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        driver.phone.includes(searchQuery)
      );
    }

    // Filter by status
    if (selectedFilter !== 'all') {
      filtered = filtered.filter(driver => driver.driver_status === selectedFilter);
    }

    setFilteredDrivers(filtered);
  }, [drivers, searchQuery, selectedFilter]);

  useEffect(() => {
    loadDrivers();
    
    // Apple-style entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDrivers();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return '#34C759';
      case 'on_trip': return '#FF9500';
      case 'offline': return '#8E8E93';
      default: return '#8E8E93';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'available': return 'Available';
      case 'on_trip': return 'On Trip';
      case 'offline': return 'Offline';
      default: return 'Unknown';
    }
  };

  const DriverCard: React.FC<{ driver: Driver }> = ({ driver }) => (
    <Card style={styles.driverCard} padding="small">
      <View style={styles.driverContent}>
        {/* Profile Photo */}
        <View style={styles.profilePhotoContainer}>
          <View style={styles.profilePhoto}>
            <Ionicons name="person" size={24} color={colors.primary} />
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(driver.driver_status) }]} />
        </View>

        {/* Driver Info */}
        <View style={styles.driverInfo}>
          <BodyText style={styles.driverName}>
            {driver.full_name}
          </BodyText>
          <BodyText style={styles.driverEmail}>
            {driver.email}
          </BodyText>
          <BodyText style={styles.driverPhone}>
            {driver.phone}
          </BodyText>
          {driver.assigned_vehicle && (
            <View style={styles.vehicleInfo}>
              <Ionicons name="car" size={14} color={colors.textSecondary} />
              <BodyText style={styles.vehicleText}>
                {driver.assigned_vehicle}
              </BodyText>
            </View>
          )}
        </View>

        {/* Status & Actions */}
        <View style={styles.driverActions}>
          <TouchableOpacity 
            style={[styles.statusIndicator, { backgroundColor: `${getStatusColor(driver.driver_status)}20` }]}
            onPress={() => handleToggleDriverStatus(driver)}
          >
            <BodyText style={StyleSheet.flatten([styles.statusText, { color: getStatusColor(driver.driver_status) }])}>
              {getStatusText(driver.driver_status)}
            </BodyText>
          </TouchableOpacity>
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.actionButton} onPress={() => handleEditDriver(driver)}>
              <Ionicons name="pencil" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Card>
  );

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
      <TextInput
        style={styles.searchInput}
        placeholder="Search by name, email, or phone..."
        placeholderTextColor={colors.textSecondary}
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
    </View>
  );

  const renderFilterBar = () => (
    <View style={styles.filterRow}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusFilters}>
        {(['all', 'available', 'on_trip', 'offline'] as const).map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.statusFilter,
              selectedFilter === filter && styles.activeStatusFilter
            ]}
            onPress={() => setSelectedFilter(filter)}
          >
            <BodyText style={StyleSheet.flatten([
              styles.statusFilterText,
              selectedFilter === filter && styles.activeStatusFilterText
            ])}>
              {filter === 'all' ? 'All' : filter.charAt(0).toUpperCase() + filter.slice(1).replace('_', ' ')}
            </BodyText>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <BodyText>Loading drivers...</BodyText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View 
        style={[
          styles.animatedContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      >
        <ScrollView 
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        >
          {/* Search and Filters */}
          <View style={styles.filtersSection}>
            {renderSearchBar()}
            {renderFilterBar()}
          </View>

          {/* Drivers List */}
          {filteredDrivers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="people-outline" size={64} color={colors.textSecondary} />
              </View>
              <BodyText style={styles.emptyTitle}>
                {searchQuery || selectedFilter !== 'all' 
                  ? 'No drivers found' 
                  : 'No drivers yet'
                }
              </BodyText>
              <BodyText style={styles.emptyText}>
                {searchQuery || selectedFilter !== 'all' 
                  ? 'Try adjusting your search or filters.' 
                  : 'Add your first driver to get started.'
                }
              </BodyText>
            </View>
          ) : (
            <View style={styles.driversList}>
              {filteredDrivers.map((driver) => (
                <DriverCard key={driver.id} driver={driver} />
              ))}
            </View>
          )}
          
          <View style={styles.bottomSpacing} />
        </ScrollView>

        {/* Floating Add Button */}
        <TouchableOpacity
          style={styles.fab}
          onPress={handleAddDriver}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={24} color={colors.white} />
        </TouchableOpacity>
      </Animated.View>

      {/* Edit Driver Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Heading2>Edit Driver</Heading2>
            <TouchableOpacity onPress={() => setShowEditModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <Input
              label="Full Name"
              value={editForm.full_name}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, full_name: text }))}
              placeholder="Enter driver's full name"
            />
            
            <Input
              label="Email"
              value={editForm.email}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, email: text }))}
              placeholder="Enter driver's email"
              keyboardType="email-address"
            />
            
            <Input
              label="Phone"
              value={editForm.phone}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, phone: text }))}
              placeholder="Enter driver's phone number"
              keyboardType="phone-pad"
            />

            <View style={styles.statusSelector}>
              <BodyText style={styles.statusLabel}>Driver Status</BodyText>
              <View style={styles.statusOptions}>
                {(['available', 'on_trip', 'offline'] as const).map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      editForm.driver_status === status && styles.statusOptionActive
                    ]}
                    onPress={() => setEditForm(prev => ({ ...prev, driver_status: status }))}
                  >
                    <BodyText style={StyleSheet.flatten([
                      styles.statusOptionText,
                      editForm.driver_status === status && styles.statusOptionTextActive
                    ])}>
                      {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
                    </BodyText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setShowEditModal(false)}
                style={styles.modalButton}
              />
              <Button
                title="Update Driver"
                onPress={handleUpdateDriver}
                style={styles.modalButton}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Add Driver Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Heading2>Add New Driver</Heading2>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <Input
              label="Full Name"
              value={editForm.full_name}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, full_name: text }))}
              placeholder="Enter driver's full name"
            />
            
            <Input
              label="Email"
              value={editForm.email}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, email: text }))}
              placeholder="Enter driver's email"
              keyboardType="email-address"
            />
            
            <Input
              label="Phone"
              value={editForm.phone}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, phone: text }))}
              placeholder="Enter driver's phone number"
              keyboardType="phone-pad"
            />

            <View style={styles.passwordContainer}>
              <View style={styles.passwordInputContainer}>
                <Input
                  label="Temporary Password"
                  value={editForm.password}
                  onChangeText={(text) => setEditForm(prev => ({ ...prev, password: text }))}
                  placeholder="Type your own temporary password"
                  secureTextEntry={false}
                />
              </View>
              <TouchableOpacity
                style={styles.generatePasswordButton}
                onPress={() => setEditForm(prev => ({ ...prev, password: generateTempPassword() }))}
              >
                <Ionicons name="refresh" size={16} color={colors.primary} />
                <BodyText style={styles.generatePasswordText}>Generate</BodyText>
              </TouchableOpacity>
            </View>

            <View style={styles.passwordInfo}>
              <Ionicons name="information-circle" size={16} color={colors.primary} style={styles.infoIcon} />
              <BodyText style={styles.passwordInfoText}>
                Create a temporary password for the driver. Share it with them so they can sign in.
              </BodyText>
            </View>

            <View style={styles.statusSelector}>
              <BodyText style={styles.statusLabel}>Initial Status</BodyText>
              <View style={styles.statusOptions}>
                {(['available', 'offline'] as const).map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      editForm.driver_status === status && styles.statusOptionActive
                    ]}
                    onPress={() => setEditForm(prev => ({ ...prev, driver_status: status }))}
                  >
                    <BodyText style={StyleSheet.flatten([
                      styles.statusOptionText,
                      editForm.driver_status === status && styles.statusOptionTextActive
                    ])}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </BodyText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setShowAddModal(false)}
                style={styles.modalButton}
              />
              <Button
                title="Add Driver"
                onPress={handleCreateDriver}
                style={styles.modalButton}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  animatedContainer: {
    flex: 1,
  },

  // Scroll Container
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },

  // Filters Section
  filtersSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    height: 48,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusFilters: {
    flex: 1,
  },
  statusFilter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.gray100,
    marginRight: spacing.sm,
    minWidth: 80,
    alignItems: 'center',
  },
  activeStatusFilter: {
    backgroundColor: colors.primary,
  },
  statusFilterText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  activeStatusFilterText: {
    color: colors.white,
  },

  // Drivers List
  driversList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  driverCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
    marginBottom: spacing.xs,
  },
  driverContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  
  // Profile Photo
  profilePhotoContainer: {
    position: 'relative',
    marginRight: spacing.md,
  },
  profilePhoto: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.white,
  },
  
  // Driver Info
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
    marginBottom: 0,
  },
  driverEmail: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    marginBottom: 0,
  },
  driverPhone: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray50,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  vehicleText: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    fontWeight: typography.fontWeight.medium,
  },
  
  // Driver Actions
  driverActions: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  statusIndicator: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    minWidth: 68,
    alignItems: 'center',
  },
  statusText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Empty State
  emptyContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl * 2,
    alignItems: 'center',
  },
  emptyIconContainer: {
    marginBottom: spacing.lg,
    opacity: 0.5,
  },
  emptyTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Bottom Spacing
  bottomSpacing: {
    height: spacing.xxl,
  },

  // Floating Action Button
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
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

  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  modalButton: {
    flex: 1,
  },

  // Status Selector
  statusSelector: {
    marginTop: spacing.lg,
  },
  statusLabel: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  statusOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statusOption: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.gray200,
  },
  statusOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  statusOptionText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  statusOptionTextActive: {
    color: colors.white,
  },

  // Password Container Styles
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  passwordInputContainer: {
    flex: 1,
  },
  generatePasswordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  generatePasswordText: {
    fontSize: typography.fontSize.sm,
    color: colors.primary,
    fontWeight: typography.fontWeight.medium,
  },

  // Password Info Styles
  passwordInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.primaryLight,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  infoIcon: {
    marginRight: spacing.sm,
    marginTop: 2,
  },
  passwordInfoText: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.primaryDark,
    lineHeight: 20,
  },
});

export default MyDriversScreen;
