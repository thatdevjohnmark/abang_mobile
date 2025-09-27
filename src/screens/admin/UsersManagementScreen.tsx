import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../../api/supabase';
import { BodyText, Heading1, Heading2 } from '../../components/ui';
import { borderRadius, colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';

interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: 'admin' | 'operator' | 'driver' | 'passenger';
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  operator_id?: string;
  operator_name?: string;
}

export default function UsersManagementScreen() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<'all' | 'admin' | 'operator' | 'driver' | 'passenger'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchQuery, selectedRole]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('users')
        .select(`
          *,
          operator:users!users_operator_id_fkey(full_name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const usersWithOperatorNames = data?.map(user => ({
        ...user,
        operator_name: user.operator?.full_name
      })) || [];

      setUsers(usersWithOperatorNames);
    } catch (error) {
      console.error('Error fetching users:', error);
      Alert.alert('Error', 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(user =>
        user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.phone?.includes(searchQuery)
      );
    }

    // Filter by role
    if (selectedRole !== 'all') {
      filtered = filtered.filter(user => user.role === selectedRole);
    }

    setFilteredUsers(filtered);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  const handleUserPress = (user: User) => {
    Alert.alert(
      user.full_name || user.email,
      `Role: ${user.role}\nEmail: ${user.email}\nPhone: ${user.phone || 'N/A'}\nStatus: ${user.is_visible ? 'Visible' : 'Hidden'}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Edit', onPress: () => console.log('Edit user:', user.id) },
        { text: 'Delete', style: 'destructive', onPress: () => handleDeleteUser(user) }
      ]
    );
  };

  const handleDeleteUser = (user: User) => {
    Alert.alert(
      'Delete User',
      `Are you sure you want to delete ${user.full_name || user.email}?`,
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
                .eq('id', user.id);

              if (error) throw error;

              Alert.alert('Success', 'User deleted successfully');
              fetchUsers();
            } catch (error) {
              console.error('Error deleting user:', error);
              Alert.alert('Error', 'Failed to delete user');
            }
          }
        }
      ]
    );
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return colors.error;
      case 'operator': return colors.primary;
      case 'driver': return colors.success;
      case 'passenger': return colors.warning;
      default: return colors.textSecondary;
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return 'shield';
      case 'operator': return 'business';
      case 'driver': return 'person';
      case 'passenger': return 'people';
      default: return 'person';
    }
  };

  const renderUserCard = (user: User) => (
    <TouchableOpacity
      key={user.id}
      style={[styles.userCard, viewMode === 'grid' && styles.userCardGrid]}
      onPress={() => handleUserPress(user)}
    >
      <View style={styles.userHeader}>
        <View style={[styles.userAvatar, { backgroundColor: getRoleColor(user.role) + '15' }]}>
          <Ionicons name={getRoleIcon(user.role) as any} size={24} color={getRoleColor(user.role)} />
        </View>
        <View style={styles.userInfo}>
          <BodyText style={styles.userName}>{user.full_name || 'No Name'}</BodyText>
          <BodyText style={styles.userEmail}>{user.email}</BodyText>
          {user.operator_name && (
            <BodyText style={styles.userOperator}>Operator: {user.operator_name}</BodyText>
          )}
        </View>
        <View style={styles.userStatus}>
          <View style={[styles.roleBadge, { backgroundColor: getRoleColor(user.role) }]}>
            <BodyText style={styles.roleText}>{user.role.toUpperCase()}</BodyText>
          </View>
          <View style={[styles.visibilityBadge, { backgroundColor: user.is_visible ? colors.success : colors.gray300 }]}>
            <Ionicons 
              name={user.is_visible ? 'eye' : 'eye-off'} 
              size={12} 
              color={colors.white} 
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Heading1 color={colors.white}>User Management</Heading1>
            <BodyText color={colors.white} style={{ opacity: 0.8 }}>
              Manage operators, drivers, and passengers
            </BodyText>
          </View>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => setShowCreateModal(true)}
          >
            <Ionicons name="add" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Search and Filters */}
        <View style={styles.filtersSection}>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          <View style={styles.filterRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.roleFilters}>
              {(['all', 'admin', 'operator', 'driver', 'passenger'] as const).map((role) => (
                <TouchableOpacity
                  key={role}
                  style={[
                    styles.roleFilter,
                    selectedRole === role && styles.activeRoleFilter
                  ]}
                  onPress={() => setSelectedRole(role)}
                >
                  <BodyText style={[
                    styles.roleFilterText,
                    selectedRole === role && styles.activeRoleFilterText
                  ]}>
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </BodyText>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.viewToggle}>
              <TouchableOpacity
                style={[styles.viewButton, viewMode === 'list' && styles.activeViewButton]}
                onPress={() => setViewMode('list')}
              >
                <Ionicons name="list" size={20} color={viewMode === 'list' ? colors.white : colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewButton, viewMode === 'grid' && styles.activeViewButton]}
                onPress={() => setViewMode('grid')}
              >
                <Ionicons name="grid" size={20} color={viewMode === 'grid' ? colors.white : colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Users List */}
        <View style={styles.usersSection}>
          <View style={styles.sectionHeader}>
            <Heading2>Users ({filteredUsers.length})</Heading2>
            <BodyText style={styles.sectionSubtitle}>
              {selectedRole === 'all' ? 'All users' : `${selectedRole}s`} in the system
            </BodyText>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <BodyText>Loading users...</BodyText>
            </View>
          ) : filteredUsers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={48} color={colors.textSecondary} />
              <BodyText style={styles.emptyText}>No users found</BodyText>
              <BodyText style={styles.emptySubtext}>
                {searchQuery ? 'Try adjusting your search' : 'No users match the current filters'}
              </BodyText>
            </View>
          ) : (
            <View style={[styles.usersList, viewMode === 'grid' && styles.usersGrid]}>
              {filteredUsers.map(renderUserCard)}
            </View>
          )}
        </View>

        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Create User Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Heading2>Create New User</Heading2>
            <TouchableOpacity onPress={() => setShowCreateModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <BodyText style={styles.modalText}>
              User creation form will be implemented here.
            </BodyText>
            <BodyText style={styles.modalText}>
              This will include fields for name, email, role, and other user details.
            </BodyText>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  
  // Header
  header: {
    backgroundColor: colors.primary,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.white + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Scroll Container
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },

  // Filters Section
  filtersSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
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
    paddingVertical: spacing.md,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roleFilters: {
    flex: 1,
  },
  roleFilter: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray100,
    marginRight: spacing.sm,
  },
  activeRoleFilter: {
    backgroundColor: colors.primary,
  },
  roleFilterText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  activeRoleFilterText: {
    color: colors.white,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.md,
    padding: 2,
  },
  viewButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  activeViewButton: {
    backgroundColor: colors.primary,
  },

  // Users Section
  usersSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  sectionHeader: {
    marginBottom: spacing.md,
  },
  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginTop: spacing.xs,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
  },
  emptySubtext: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
  },
  usersList: {
    gap: spacing.sm,
  },
  usersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  // User Card
  userCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  userCardGrid: {
    width: '48%',
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  userOperator: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },
  userStatus: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  roleBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  roleText: {
    fontSize: typography.fontSize.xs,
    color: colors.white,
    fontWeight: typography.fontWeight.bold,
  },
  visibilityBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Modal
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
  modalText: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },

  // Bottom Spacing
  bottomSpacing: {
    height: spacing.xxl,
  },
});
