import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Dimensions,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import AdminMapView from '../../components/AdminMapView';
import { BodyText, Card, Heading1, Heading2 } from '../../components/ui';
import { borderRadius, colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';
import { useSystemStats } from '../../hooks/useSystemStats';

const { width, height } = Dimensions.get('window');

interface QuickStat {
  id: string;
  title: string;
  value: string;
  icon: string;
  color: string;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
}

interface AlertItem {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  timestamp: string;
  action?: string;
}

export default function MainDashboardScreen() {
  const { user } = useAuth();
  const { stats, loading: statsLoading, refetch: refetchStats } = useSystemStats();
  const [refreshing, setRefreshing] = useState(false);
  const [showFullMap, setShowFullMap] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'drivers' | 'vehicles' | 'trips'>('all');

  const userName = user?.profile?.full_name || user?.email?.split('@')[0] || 'Admin';

  // Quick stats data
  const quickStats: QuickStat[] = [
    {
      id: 'operators',
      title: 'Operators',
      value: stats.totalOperators.toString(),
      icon: 'business',
      color: colors.primary,
      trend: 'up',
      trendValue: '+2'
    },
    {
      id: 'drivers',
      title: 'Drivers',
      value: stats.totalDrivers.toString(),
      icon: 'people',
      color: colors.success,
      trend: 'up',
      trendValue: '+5'
    },
    {
      id: 'vehicles',
      title: 'Vehicles',
      value: stats.totalVehicles.toString(),
      icon: 'car',
      color: colors.warning,
      trend: 'stable',
      trendValue: '0'
    },
    {
      id: 'active-trips',
      title: 'Active Trips',
      value: stats.activeTrips.toString(),
      icon: 'checkmark-circle',
      color: colors.primaryDark,
      trend: 'up',
      trendValue: '+3'
    }
  ];

  // Mock alerts data
  const alerts: AlertItem[] = [
    {
      id: '1',
      type: 'warning',
      title: 'High Server Load',
      message: 'Server load is at 85%. Consider scaling resources.',
      timestamp: '2 minutes ago',
      action: 'View Details'
    },
    {
      id: '2',
      type: 'info',
      title: 'New Driver Registered',
      message: 'John Doe has joined the platform.',
      timestamp: '15 minutes ago',
      action: 'View Profile'
    },
    {
      id: '3',
      type: 'success',
      title: 'System Update Complete',
      message: 'All systems are running on the latest version.',
      timestamp: '1 hour ago'
    }
  ];

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetchStats();
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAlertAction = (alert: AlertItem) => {
    Alert.alert(alert.title, alert.message, [
      { text: 'OK', style: 'default' },
      ...(alert.action ? [{ text: alert.action, style: 'default' }] : [])
    ]);
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'error': return 'alert-circle';
      case 'warning': return 'warning';
      case 'success': return 'checkmark-circle';
      case 'info': return 'information-circle';
      default: return 'information-circle';
    }
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'error': return colors.error;
      case 'warning': return colors.warning;
      case 'success': return colors.success;
      case 'info': return colors.primary;
      default: return colors.textSecondary;
    }
  };

  const getTrendIcon = (trend?: string) => {
    switch (trend) {
      case 'up': return 'trending-up';
      case 'down': return 'trending-down';
      case 'stable': return 'remove';
      default: return 'remove';
    }
  };

  const getTrendColor = (trend?: string) => {
    switch (trend) {
      case 'up': return colors.success;
      case 'down': return colors.error;
      case 'stable': return colors.textSecondary;
      default: return colors.textSecondary;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Heading1 color={colors.textPrimary} style={styles.headerTitle}>
              Dashboard
            </Heading1>
            <BodyText color={colors.textSecondary} style={styles.headerSubtitle}>
              Welcome back, {userName}
            </BodyText>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={() => setShowFullMap(true)}
            >
              <Ionicons name="expand" size={20} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerButton}>
              <Ionicons name="notifications" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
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
        {/* Interactive Map Section */}
        <View style={styles.mapSection}>
          <View style={styles.mapHeader}>
            <Heading2>System Overview</Heading2>
            <View style={styles.mapFilters}>
              {(['all', 'drivers', 'vehicles', 'trips'] as const).map((filter) => (
                <TouchableOpacity
                  key={filter}
                  style={[
                    styles.filterButton,
                    selectedFilter === filter && styles.activeFilter
                  ]}
                  onPress={() => setSelectedFilter(filter)}
                >
                  <BodyText style={[
                    styles.filterText,
                    selectedFilter === filter && styles.activeFilterText
                  ]}>
                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </BodyText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          <View style={styles.mapContainer}>
            <AdminMapView />
            <TouchableOpacity 
              style={styles.expandMapButton}
              onPress={() => setShowFullMap(true)}
            >
              <Ionicons name="expand" size={24} color={colors.white} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsSection}>
          <View style={styles.sectionHeader}>
            <Heading2>Quick Stats</Heading2>
            <BodyText style={styles.sectionSubtitle}>Real-time system metrics</BodyText>
          </View>
          
          <View style={styles.statsGrid}>
            {quickStats.map((stat) => (
              <Card key={stat.id} style={styles.statCard} padding="medium">
                <View style={styles.statContent}>
                  <View style={[styles.statIcon, { backgroundColor: stat.color + '15' }]}>
                    <Ionicons name={stat.icon as any} size={24} color={stat.color} />
                  </View>
                  <View style={styles.statInfo}>
                    <BodyText style={styles.statValue}>{stat.value}</BodyText>
                    <BodyText style={styles.statTitle}>{stat.title}</BodyText>
                    {stat.trend && (
                      <View style={styles.statTrend}>
                        <Ionicons 
                          name={getTrendIcon(stat.trend)} 
                          size={12} 
                          color={getTrendColor(stat.trend)} 
                        />
                        <BodyText style={[styles.trendText, { color: getTrendColor(stat.trend) }]}>
                          {stat.trendValue}
                        </BodyText>
                      </View>
                    )}
                  </View>
                </View>
              </Card>
            ))}
          </View>
        </View>

        {/* System Health */}
        <View style={styles.healthSection}>
          <View style={styles.sectionHeader}>
            <Heading2>System Health</Heading2>
            <BodyText style={styles.sectionSubtitle}>Current system status</BodyText>
          </View>
          
          <Card style={styles.healthCard} padding="large">
            <View style={styles.healthContent}>
              <View style={styles.healthStatus}>
                <Ionicons 
                  name={stats.systemHealth === 'healthy' ? 'checkmark-circle' : 'warning'} 
                  size={32} 
                  color={stats.systemHealth === 'healthy' ? colors.success : colors.warning} 
                />
                <View style={styles.healthInfo}>
                  <BodyText style={styles.healthTitle}>
                    System {stats.systemHealth.charAt(0).toUpperCase() + stats.systemHealth.slice(1)}
                  </BodyText>
                  <BodyText style={styles.healthSubtitle}>
                    Response: {stats.responseTime}ms • Load: {stats.serverLoad}%
                  </BodyText>
                </View>
              </View>
              <View style={styles.healthMetrics}>
                <View style={styles.metricItem}>
                  <BodyText style={styles.metricLabel}>Response Time</BodyText>
                  <BodyText style={[
                    styles.metricValue,
                    { color: stats.responseTime > 200 ? colors.error : colors.success }
                  ]}>
                    {stats.responseTime}ms
                  </BodyText>
                </View>
                <View style={styles.metricItem}>
                  <BodyText style={styles.metricLabel}>Server Load</BodyText>
                  <BodyText style={[
                    styles.metricValue,
                    { color: stats.serverLoad > 80 ? colors.error : colors.success }
                  ]}>
                    {stats.serverLoad}%
                  </BodyText>
                </View>
              </View>
            </View>
          </Card>
        </View>

        {/* Alerts */}
        <View style={styles.alertsSection}>
          <View style={styles.sectionHeader}>
            <Heading2>Recent Alerts</Heading2>
            <BodyText style={styles.sectionSubtitle}>System notifications and updates</BodyText>
          </View>
          
          <View style={styles.alertsList}>
            {alerts.map((alert) => (
              <TouchableOpacity
                key={alert.id}
                style={styles.alertItem}
                onPress={() => handleAlertAction(alert)}
              >
                <View style={[styles.alertIcon, { backgroundColor: getAlertColor(alert.type) + '15' }]}>
                  <Ionicons 
                    name={getAlertIcon(alert.type) as any} 
                    size={20} 
                    color={getAlertColor(alert.type)} 
                  />
                </View>
                <View style={styles.alertContent}>
                  <BodyText style={styles.alertTitle}>{alert.title}</BodyText>
                  <BodyText style={styles.alertMessage}>{alert.message}</BodyText>
                  <BodyText style={styles.alertTime}>{alert.timestamp}</BodyText>
                </View>
                {alert.action && (
                  <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsSection}>
          <View style={styles.sectionHeader}>
            <Heading2>Quick Actions</Heading2>
            <BodyText style={styles.sectionSubtitle}>Common administrative tasks</BodyText>
          </View>
          
          <View style={styles.actionGrid}>
            <TouchableOpacity style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: colors.primary + '15' }]}>
                <Ionicons name="people" size={24} color={colors.primary} />
              </View>
              <BodyText style={styles.actionTitle}>Manage Users</BodyText>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: colors.success + '15' }]}>
                <Ionicons name="car" size={24} color={colors.success} />
              </View>
              <BodyText style={styles.actionTitle}>Manage Vehicles</BodyText>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: colors.warning + '15' }]}>
                <Ionicons name="analytics" size={24} color={colors.warning} />
              </View>
              <BodyText style={styles.actionTitle}>View Reports</BodyText>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: colors.primaryDark + '15' }]}>
                <Ionicons name="settings" size={24} color={colors.primaryDark} />
              </View>
              <BodyText style={styles.actionTitle}>System Settings</BodyText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Full Screen Map Modal */}
      <Modal
        visible={showFullMap}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setShowFullMap(false)}
      >
        <View style={styles.fullMapContainer}>
          <View style={styles.fullMapHeader}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowFullMap(false)}
            >
              <Ionicons name="close" size={24} color={colors.white} />
            </TouchableOpacity>
            <Heading2 color={colors.white}>System Map</Heading2>
            <View style={styles.placeholder} />
          </View>
          <AdminMapView />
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
  
  // Header Styles
  header: {
    backgroundColor: colors.surface,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderBottomColor: colors.gray2,
    borderBottomWidth: 0.5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: typography.fontSize.sm,
    opacity: 0.8,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray1,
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

  // Map Section
  mapSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  mapFilters: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  filterButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.gray100,
  },
  activeFilter: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },
  activeFilterText: {
    color: colors.white,
  },
  mapContainer: {
    height: height * 0.4,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  expandMapButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },

  // Section Styles
  statsSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  healthSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  alertsSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  actionsSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },

  // Section Headers
  sectionHeader: {
    marginBottom: spacing.md,
  },
  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    marginTop: spacing.xs,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statCard: {
    width: (width - spacing.lg * 2 - spacing.sm) / 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  statInfo: {
    flex: 1,
  },
  statValue: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  statTitle: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  statTrend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  trendText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.medium,
  },

  // Health Card
  healthCard: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  healthContent: {
    gap: spacing.md,
  },
  healthStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  healthInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  healthTitle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  healthSubtitle: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  healthMetrics: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  metricValue: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
  },

  // Alerts
  alertsList: {
    gap: spacing.sm,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  alertIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  alertMessage: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  alertTime: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },

  // Action Grid
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionCard: {
    width: (width - spacing.lg * 2 - spacing.sm) / 2,
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  actionTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
    textAlign: 'center',
  },

  // Full Map Modal
  fullMapContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fullMapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.white + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    width: 40,
  },

  // Bottom Spacing
  bottomSpacing: {
    height: spacing.xxl,
  },
});
