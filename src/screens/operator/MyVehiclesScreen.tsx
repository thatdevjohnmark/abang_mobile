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
import { supabase } from '../../api/supabase';
import { BodyText, Button, Heading2, Input, Typography } from '../../components/ui';
import { borderRadius, colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';

const { width } = Dimensions.get('window');

interface Vehicle {
  id: string;
  plate_number: string;
  body_number?: string;
  capacity: number;
  status: 'available' | 'in_use' | 'maintenance';
  driver_name?: string;
  current_location?: string;
  last_updated?: string;
}

const MyVehiclesScreen: React.FC = () => {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.95));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'available' | 'in_use' | 'maintenance'>('all');
  
  // Vehicle management states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [editForm, setEditForm] = useState({
    plate_number: '',
    body_number: '',
    capacity: '',
    status: 'available' as 'available' | 'in_use' | 'maintenance'
  });

  const loadVehicles = async () => {
    try {
      if (!user?.profile?.id) return;

      const operatorId = user.profile.id;

      // Load vehicles with driver information
      const { data: vehiclesData, error: vehiclesError } = await supabase
        .from('vehicles')
        .select(`
          id,
          plate_number,
          body_number,
          capacity,
          status,
          updated_at,
          driver:users!vehicles_driver_id_fkey (
            full_name
          )
        `)
        .eq('operator_id', operatorId)
        .eq('is_visible', true);

      if (vehiclesError) {
        console.error('Error loading vehicles:', vehiclesError);
        Alert.alert('Error', 'Failed to load vehicles');
        return;
      }

      // Transform data and enrich with latest location from unified locations table
      const transformedVehicles = vehiclesData
        ? await Promise.all(
            vehiclesData.map(async (vehicle: any) => {
              try {
                const { data: latestLocation } = await supabase
                  .from('locations')
                  .select('latitude, longitude, recorded_at')
                  .eq('vehicle_id', vehicle.id)
                  .order('recorded_at', { ascending: false })
                  .limit(1)
                  .maybeSingle();

                const coordText = latestLocation
                  ? `${latestLocation.latitude.toFixed(4)}, ${latestLocation.longitude.toFixed(4)}`
                  : 'Location unknown';

                return {
                  id: vehicle.id,
                  plate_number: vehicle.plate_number,
                  body_number: vehicle.body_number,
                  capacity: vehicle.capacity,
                  status: vehicle.status || 'available',
                  driver_name: vehicle.driver?.full_name,
                  current_location: coordText,
                  last_updated: latestLocation?.recorded_at || vehicle.updated_at,
                } as Vehicle;
              } catch (e) {
                return {
                  id: vehicle.id,
                  plate_number: vehicle.plate_number,
                  body_number: vehicle.body_number,
                  capacity: vehicle.capacity,
                  status: vehicle.status || 'available',
                  driver_name: vehicle.driver?.full_name,
                  current_location: 'Location unknown',
                  last_updated: vehicle.updated_at,
                } as Vehicle;
              }
            })
          )
        : [];

      setVehicles(transformedVehicles);
      setFilteredVehicles(transformedVehicles);
    } catch (error) {
      console.error('Error loading vehicles:', error);
      Alert.alert('Error', 'Failed to load vehicles');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  // Vehicle management functions
  const handleEditVehicle = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setEditForm({
      plate_number: vehicle.plate_number,
      body_number: vehicle.body_number || '',
      capacity: vehicle.capacity.toString(),
      status: vehicle.status
    });
    setShowEditModal(true);
  };

  const handleUpdateVehicle = async () => {
    if (!selectedVehicle) return;

    try {
      const { error } = await supabase
        .from('vehicles')
        .update({
          plate_number: editForm.plate_number,
          body_number: editForm.body_number || null,
          capacity: parseInt(editForm.capacity),
          status: editForm.status,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedVehicle.id);

      if (error) throw error;

      Alert.alert('Success', 'Vehicle updated successfully');
      setShowEditModal(false);
      setSelectedVehicle(null);
      loadVehicles();
    } catch (error) {
      console.error('Error updating vehicle:', error);
      Alert.alert('Error', 'Failed to update vehicle');
    }
  };

  const handleDeleteVehicle = (vehicle: Vehicle) => {
    Alert.alert(
      'Delete Vehicle',
      `Are you sure you want to delete vehicle ${vehicle.plate_number}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('vehicles')
                .delete()
                .eq('id', vehicle.id);

              if (error) throw error;

              Alert.alert('Success', 'Vehicle deleted successfully');
              loadVehicles();
            } catch (error) {
              console.error('Error deleting vehicle:', error);
              Alert.alert('Error', 'Failed to delete vehicle');
            }
          }
        }
      ]
    );
  };

  const handleToggleVehicleStatus = async (vehicle: Vehicle) => {
    const statusOptions: ('available' | 'in_use' | 'maintenance')[] = ['available', 'in_use', 'maintenance'];
    const currentIndex = statusOptions.indexOf(vehicle.status);
    const newStatus = statusOptions[(currentIndex + 1) % statusOptions.length];
    
    try {
      const { error } = await supabase
        .from('vehicles')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', vehicle.id);

      if (error) throw error;

      Alert.alert('Success', `Vehicle status updated to ${getStatusText(newStatus)}`);
      loadVehicles();
    } catch (error) {
      console.error('Error updating vehicle status:', error);
      Alert.alert('Error', 'Failed to update vehicle status');
    }
  };

  const handleAddVehicle = () => {
    setEditForm({
      plate_number: '',
      body_number: '',
      capacity: '',
      status: 'available'
    });
    setSelectedVehicle(null);
    setShowAddModal(true);
  };

  const handleCreateVehicle = async () => {
    if (!user?.profile?.id) return;

    try {
      const { error } = await supabase
        .from('vehicles')
        .insert({
          plate_number: editForm.plate_number,
          body_number: editForm.body_number || null,
          capacity: parseInt(editForm.capacity),
          status: editForm.status,
          operator_id: user.profile.id, // Auto-assign to current operator
          is_visible: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      Alert.alert('Success', 'Vehicle added successfully');
      setShowAddModal(false);
      loadVehicles();
    } catch (error) {
      console.error('Error creating vehicle:', error);
      Alert.alert('Error', 'Failed to create vehicle');
    }
  };

  // Filter vehicles based on search and status
  useEffect(() => {
    let filtered = vehicles;

    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(vehicle =>
        vehicle.plate_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vehicle.body_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vehicle.driver_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by status
    if (selectedFilter !== 'all') {
      filtered = filtered.filter(vehicle => vehicle.status === selectedFilter);
    }

    setFilteredVehicles(filtered);
  }, [vehicles, searchQuery, selectedFilter]);

  useEffect(() => {
    loadVehicles();
    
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
    loadVehicles();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return '#34C759';
      case 'in_use': return '#FF9500';
      case 'maintenance': return '#FF3B30';
      default: return '#8E8E93';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'available': return 'Available';
      case 'in_use': return 'In Use';
      case 'maintenance': return 'Maintenance';
      default: return 'Unknown';
    }
  };

  const VehicleCard: React.FC<{ vehicle: Vehicle }> = ({ vehicle }) => (
    <TouchableOpacity activeOpacity={0.6} style={styles.vehicleCardTouchable}>
      <Animated.View style={styles.vehicleCard}>
        <View style={styles.vehicleContent}>
          {/* Vehicle Icon */}
          <View style={styles.vehicleIconContainer}>
            <View style={[styles.vehicleIcon, { backgroundColor: `${getStatusColor(vehicle.status)}15` }]}>
              <Ionicons name="car" size={24} color={getStatusColor(vehicle.status)} />
            </View>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(vehicle.status) }]} />
          </View>

          {/* Vehicle Info */}
          <View style={styles.vehicleInfo}>
            <Typography variant="title3" style={styles.vehiclePlate}>
              {vehicle.plate_number}
            </Typography>
            {vehicle.body_number && (
              <Typography variant="body2" style={styles.vehicleBody}>
                Body #{vehicle.body_number}
              </Typography>
            )}
            <View style={styles.vehicleDetails}>
              <View style={styles.detailRow}>
                <Ionicons name="people" size={14} color="#8E8E93" />
                <Typography variant="caption1" style={styles.detailText}>
                  {vehicle.capacity} seats
                </Typography>
              </View>
              {vehicle.driver_name && (
                <View style={styles.detailRow}>
                  <Ionicons name="person" size={14} color="#8E8E93" />
                  <Typography variant="caption1" style={[styles.detailText, { color: colors.primary }]}>
                    {vehicle.driver_name}
                  </Typography>
                </View>
              )}
            </View>
          </View>

          {/* Status & Actions */}
          <View style={styles.vehicleActions}>
            <TouchableOpacity 
              style={[styles.statusIndicator, { backgroundColor: `${getStatusColor(vehicle.status)}20` }]}
              onPress={() => handleToggleVehicleStatus(vehicle)}
            >
              <Typography variant="caption1" style={[styles.statusText, { color: getStatusColor(vehicle.status) }]}>
                {getStatusText(vehicle.status)}
              </Typography>
            </TouchableOpacity>
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.actionButton} onPress={() => handleEditVehicle(vehicle)}>
                <Ionicons name="pencil" size={16} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={() => handleDeleteVehicle(vehicle)}>
                <Ionicons name="trash" size={16} color={colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
      <TextInput
        style={styles.searchInput}
        placeholder="Search by plate, body number, or driver..."
        placeholderTextColor={colors.textSecondary}
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
    </View>
  );

  const renderFilterBar = () => (
    <View style={styles.filterRow}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusFilters}>
        {(['all', 'available', 'in_use', 'maintenance'] as const).map((filter) => (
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
        <Typography variant="body1">Loading vehicles...</Typography>
      </View>
    );
  }

  return (
    <View style={styles.container}>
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

        {/* Vehicles List */}
        {filteredVehicles.length === 0 ? (
          <View style={styles.emptyContainer}>
            <BodyText style={styles.emptyText}>
              {searchQuery || selectedFilter !== 'all' 
                ? 'No vehicles found matching your search.' 
                : 'No vehicles found. Vehicles will appear here once they\'re added to your fleet.'
              }
            </BodyText>
          </View>
        ) : (
          <View style={styles.vehiclesList}>
            {filteredVehicles.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} />
            ))}
          </View>
        )}
        
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Floating Add Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleAddVehicle}
      >
        <Ionicons name="add" size={24} color={colors.white} />
      </TouchableOpacity>

      {/* Edit Vehicle Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Heading2>Edit Vehicle</Heading2>
            <TouchableOpacity onPress={() => setShowEditModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <Input
              label="Plate Number"
              value={editForm.plate_number}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, plate_number: text }))}
              placeholder="Enter plate number"
            />
            
            <Input
              label="Body Number (Optional)"
              value={editForm.body_number}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, body_number: text }))}
              placeholder="Enter body number"
            />
            
            <Input
              label="Capacity"
              value={editForm.capacity}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, capacity: text }))}
              placeholder="Enter passenger capacity"
              keyboardType="numeric"
            />

            <View style={styles.statusSelector}>
              <BodyText style={styles.statusLabel}>Vehicle Status</BodyText>
              <View style={styles.statusOptions}>
                {(['available', 'in_use', 'maintenance'] as const).map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      editForm.status === status && styles.statusOptionActive
                    ]}
                    onPress={() => setEditForm(prev => ({ ...prev, status }))}
                  >
                    <BodyText style={StyleSheet.flatten([
                      styles.statusOptionText,
                      editForm.status === status && styles.statusOptionTextActive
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
                title="Update Vehicle"
                onPress={handleUpdateVehicle}
                style={styles.modalButton}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Add Vehicle Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Heading2>Add New Vehicle</Heading2>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <Input
              label="Plate Number"
              value={editForm.plate_number}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, plate_number: text }))}
              placeholder="Enter plate number"
            />
            
            <Input
              label="Body Number (Optional)"
              value={editForm.body_number}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, body_number: text }))}
              placeholder="Enter body number"
            />
            
            <Input
              label="Capacity"
              value={editForm.capacity}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, capacity: text }))}
              placeholder="Enter passenger capacity"
              keyboardType="numeric"
            />

            <View style={styles.statusSelector}>
              <BodyText style={styles.statusLabel}>Initial Status</BodyText>
              <View style={styles.statusOptions}>
                {(['available', 'maintenance'] as const).map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      editForm.status === status && styles.statusOptionActive
                    ]}
                    onPress={() => setEditForm(prev => ({ ...prev, status }))}
                  >
                    <BodyText style={StyleSheet.flatten([
                      styles.statusOptionText,
                      editForm.status === status && styles.statusOptionTextActive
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
                title="Add Vehicle"
                onPress={handleCreateVehicle}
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
  scrollContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },


  // Scroll Content
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  
  // Filters Section
  filtersSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  searchIcon: {
    marginRight: spacing.xs,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  filterRow: {
    marginBottom: spacing.lg,
  },
  statusFilters: {
    flexDirection: 'row',
  },
  statusFilter: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.gray100,
    marginRight: spacing.xs,
  },
  activeStatusFilter: {
    backgroundColor: colors.primary,
  },
  statusFilterText: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },
  activeStatusFilterText: {
    color: colors.white,
  },

  // Action Buttons
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    padding: spacing.xs,
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyText: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  // Bottom Spacing
  bottomSpacing: {
    height: spacing.xxl,
  },

  // Floating Action Button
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
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.lg,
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
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  statusOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statusOption: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray300,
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
  
  
  // Vehicles Section
  vehiclesSection: {
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  vehiclesList: {
    gap: 12,
  },
  vehicleCardTouchable: {
    marginBottom: 12,
  },
  vehicleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  vehicleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  
  // Vehicle Icon
  vehicleIconContainer: {
    position: 'relative',
    marginRight: 16,
  },
  vehicleIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  
  // Vehicle Info
  vehicleInfo: {
    flex: 1,
  },
  vehiclePlate: {
    color: '#000000',
    fontWeight: '600',
    fontSize: 17,
    lineHeight: 22,
    marginBottom: 2,
  },
  vehicleBody: {
    color: '#8E8E93',
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 8,
  },
  vehicleDetails: {
    gap: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    color: '#8E8E93',
    fontSize: 13,
    lineHeight: 18,
    marginLeft: 4,
  },
  
  // Vehicle Actions
  vehicleActions: {
    alignItems: 'flex-end',
  },
  statusIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  statusText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  moreButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    color: '#8E8E93',
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    color: '#C7C7CC',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

export default MyVehiclesScreen;

