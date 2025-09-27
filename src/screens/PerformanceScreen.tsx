import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../config/theme';
import { useErrorHandler } from '../hooks/useErrorHandler';
import { useOffline } from '../hooks/useOffline';

interface PerformanceMetrics {
  memoryUsage: number;
  renderTime: number;
  networkLatency: number;
  errorCount: number;
  offlineActionsCount: number;
  lastSyncTime: string;
  appUptime: number;
  locationAccuracy: number;
  batteryLevel?: number;
}

export default function PerformanceScreen() {
  const { getErrorStats, getRecentErrors, clearErrorLog } = useErrorHandler();
  const { isOnline, pendingActionsCount, isSyncing } = useOffline();
  
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    loadPerformanceMetrics();
    
    // Update metrics every 5 seconds
    const interval = setInterval(loadPerformanceMetrics, 5000);
    
    return () => clearInterval(interval);
  }, []);

  const loadPerformanceMetrics = async () => {
    try {
      const errorStats = getErrorStats();
      const recentErrors = getRecentErrors(5);
      
      // Simulate performance metrics (in a real app, you'd get these from actual monitoring)
      const newMetrics: PerformanceMetrics = {
        memoryUsage: Math.random() * 100, // MB
        renderTime: Math.random() * 16, // ms
        networkLatency: Math.random() * 200, // ms
        errorCount: errorStats.total,
        offlineActionsCount: pendingActionsCount,
        lastSyncTime: new Date().toISOString(),
        appUptime: Date.now() - (Date.now() - Math.random() * 3600000), // ms
        locationAccuracy: Math.random() * 10, // meters
        batteryLevel: Math.random() * 100, // percentage
      };

      setMetrics(newMetrics);
    } catch (error) {
      console.error('Error loading performance metrics:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPerformanceMetrics();
    setRefreshing(false);
  };

  const formatUptime = (ms: number) => {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  };

  const getStatusColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value <= thresholds.good) return colors.success;
    if (value <= thresholds.warning) return colors.warning;
    return colors.error;
  };

  const renderMetricCard = (
    title: string,
    value: string,
    icon: string,
    color: string,
    subtitle?: string
  ) => (
    <View style={[styles.metricCard, { borderLeftColor: color }]}>
      <View style={styles.metricHeader}>
        <Ionicons name={icon as any} size={24} color={color} />
        <Text style={styles.metricTitle}>{title}</Text>
      </View>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      {subtitle && <Text style={styles.metricSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderStatusCard = (title: string, status: boolean, icon: string) => (
    <View style={styles.statusCard}>
      <View style={styles.statusHeader}>
        <Ionicons 
          name={icon as any} 
          size={20} 
          color={status ? colors.success : colors.error} 
        />
        <Text style={styles.statusTitle}>{title}</Text>
      </View>
      <View style={[
        styles.statusIndicator,
        { backgroundColor: status ? colors.success : colors.error }
      ]}>
        <Text style={styles.statusText}>
          {status ? 'ONLINE' : 'OFFLINE'}
        </Text>
      </View>
    </View>
  );

  const renderErrorItem = (error: any, index: number) => (
    <View key={index} style={styles.errorItem}>
      <View style={styles.errorHeader}>
        <Text style={styles.errorCode}>{error.code}</Text>
        <Text style={styles.errorTime}>
          {new Date(error.timestamp).toLocaleTimeString()}
        </Text>
      </View>
      <Text style={styles.errorMessage}>{error.message}</Text>
      {error.context && (
        <Text style={styles.errorContext}>Context: {error.context}</Text>
      )}
    </View>
  );

  if (!metrics) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading performance data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Performance Monitor</Text>
        <Text style={styles.headerSubtitle}>
          Real-time app performance metrics
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Connection Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connection Status</Text>
          <View style={styles.statusGrid}>
            {renderStatusCard('Network', isOnline, 'wifi')}
            {renderStatusCard('Sync', !isSyncing, 'sync')}
            {renderStatusCard('Offline Actions', pendingActionsCount === 0, 'cloud-upload')}
          </View>
        </View>

        {/* Performance Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance Metrics</Text>
          <View style={styles.metricsGrid}>
            {renderMetricCard(
              'Memory Usage',
              `${metrics.memoryUsage.toFixed(1)} MB`,
              'hardware-chip',
              getStatusColor(metrics.memoryUsage, { good: 50, warning: 100 })
            )}
            {renderMetricCard(
              'Render Time',
              `${metrics.renderTime.toFixed(1)} ms`,
              'speedometer',
              getStatusColor(metrics.renderTime, { good: 8, warning: 16 })
            )}
            {renderMetricCard(
              'Network Latency',
              `${metrics.networkLatency.toFixed(0)} ms`,
              'globe',
              getStatusColor(metrics.networkLatency, { good: 100, warning: 300 })
            )}
            {renderMetricCard(
              'Location Accuracy',
              `${metrics.locationAccuracy.toFixed(1)} m`,
              'location',
              getStatusColor(metrics.locationAccuracy, { good: 5, warning: 10 })
            )}
          </View>
        </View>

        {/* App Statistics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Statistics</Text>
          <View style={styles.statsGrid}>
            {renderMetricCard(
              'App Uptime',
              formatUptime(metrics.appUptime),
              'time',
              colors.primary
            )}
            {renderMetricCard(
              'Error Count',
              metrics.errorCount.toString(),
              'warning',
              metrics.errorCount > 0 ? colors.error : colors.success
            )}
            {renderMetricCard(
              'Offline Actions',
              metrics.offlineActionsCount.toString(),
              'cloud-upload',
              metrics.offlineActionsCount > 0 ? colors.warning : colors.success
            )}
            {renderMetricCard(
              'Battery Level',
              `${(metrics.batteryLevel || 0).toFixed(0)}%`,
              'battery-half',
              getStatusColor(metrics.batteryLevel || 0, { good: 20, warning: 10 })
            )}
          </View>
        </View>

        {/* Recent Errors */}
        {metrics.errorCount > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Errors</Text>
              <TouchableOpacity
                style={styles.clearButton}
                onPress={clearErrorLog}
              >
                <Text style={styles.clearButtonText}>Clear</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.errorsContainer}>
              {getRecentErrors(5).map((error, index) => renderErrorItem(error, index))}
            </View>
          </View>
        )}

        {/* Offline Actions */}
        {metrics.offlineActionsCount > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Offline Actions</Text>
            <View style={styles.offlineActionsCard}>
              <View style={styles.offlineActionsHeader}>
                <Ionicons name="cloud-upload" size={24} color={colors.warning} />
                <Text style={styles.offlineActionsTitle}>
                  {metrics.offlineActionsCount} actions pending sync
                </Text>
              </View>
              <Text style={styles.offlineActionsText}>
                These actions will be synced when you're back online.
              </Text>
            </View>
          </View>
        )}

        {/* System Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>System Information</Text>
          <View style={styles.systemInfoCard}>
            <View style={styles.systemInfoRow}>
              <Text style={styles.systemInfoLabel}>Last Sync:</Text>
              <Text style={styles.systemInfoValue}>
                {new Date(metrics.lastSyncTime).toLocaleString()}
              </Text>
            </View>
            <View style={styles.systemInfoRow}>
              <Text style={styles.systemInfoLabel}>Connection:</Text>
              <Text style={styles.systemInfoValue}>
                {isOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
            <View style={styles.systemInfoRow}>
              <Text style={styles.systemInfoLabel}>Sync Status:</Text>
              <Text style={styles.systemInfoValue}>
                {isSyncing ? 'Syncing...' : 'Idle'}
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    marginHorizontal: spacing.lg,
  },
  clearButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.error + '20',
    borderRadius: 8,
  },
  clearButtonText: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.error,
  },
  statusGrid: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  statusCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  statusTitle: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
  },
  statusIndicator: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
  },
  statusText: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.bold,
    color: 'white',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  metricCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  metricTitle: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
  },
  metricValue: {
    fontSize: typography.fontSize.title2,
    fontWeight: typography.fontWeight.bold,
  },
  metricSubtitle: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  errorsContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  errorItem: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.error + '20',
  },
  errorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  errorCode: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.bold,
    color: colors.error,
  },
  errorTime: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
  },
  errorMessage: {
    fontSize: typography.fontSize.caption1,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  errorContext: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  offlineActionsCard: {
    backgroundColor: colors.warning + '10',
    marginHorizontal: spacing.lg,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.warning + '30',
  },
  offlineActionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  offlineActionsTitle: {
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.medium,
    color: colors.warning,
  },
  offlineActionsText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
  },
  systemInfoCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  systemInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  systemInfoLabel: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
  },
  systemInfoValue: {
    fontSize: typography.fontSize.caption1,
    color: colors.textPrimary,
  },
});
