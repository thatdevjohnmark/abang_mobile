import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, spacing, typography } from '../../config/theme';

interface PerformanceMetrics {
  renderCount: number;
  lastRenderTime: number;
  averageRenderTime: number;
  memoryUsage?: number;
}

interface PerformanceMonitorProps {
  componentName: string;
  metrics: PerformanceMetrics;
  visible?: boolean;
  onToggle?: () => void;
}

export function PerformanceMonitor({ 
  componentName, 
  metrics, 
  visible = false,
  onToggle 
}: PerformanceMonitorProps) {
  const [showDetails, setShowDetails] = useState(false);

  if (!__DEV__ || !visible) {
    return null;
  }

  return (
    <>
      {/* Floating performance indicator */}
      <TouchableOpacity 
        style={styles.floatingButton}
        onPress={() => setShowDetails(true)}
      >
        <Ionicons name="speedometer" size={16} color="white" />
        <Text style={styles.floatingText}>{metrics.renderCount}</Text>
      </TouchableOpacity>

      {/* Detailed performance modal */}
      <Modal
        visible={showDetails}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDetails(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Performance Monitor</Text>
              <TouchableOpacity 
                onPress={() => setShowDetails(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.gray600} />
              </TouchableOpacity>
            </View>

            <View style={styles.metricsContainer}>
              <View style={styles.metricRow}>
                <Text style={styles.metricLabel}>Component:</Text>
                <Text style={styles.metricValue}>{componentName}</Text>
              </View>

              <View style={styles.metricRow}>
                <Text style={styles.metricLabel}>Render Count:</Text>
                <Text style={styles.metricValue}>{metrics.renderCount}</Text>
              </View>

              <View style={styles.metricRow}>
                <Text style={styles.metricLabel}>Last Render:</Text>
                <Text style={styles.metricValue}>{metrics.lastRenderTime}ms</Text>
              </View>

              <View style={styles.metricRow}>
                <Text style={styles.metricLabel}>Average Render:</Text>
                <Text style={styles.metricValue}>{metrics.averageRenderTime}ms</Text>
              </View>

              {metrics.memoryUsage && (
                <View style={styles.metricRow}>
                  <Text style={styles.metricLabel}>Memory Usage:</Text>
                  <Text style={styles.metricValue}>{metrics.memoryUsage}MB</Text>
                </View>
              )}
            </View>

            <View style={styles.performanceBar}>
              <View style={styles.performanceIndicator}>
                <Text style={styles.performanceText}>
                  {metrics.averageRenderTime < 16 ? '🟢 Excellent' : 
                   metrics.averageRenderTime < 33 ? '🟡 Good' : '🔴 Needs Optimization'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

interface PerformanceAlertProps {
  threshold: number;
  currentValue: number;
  metric: string;
  onDismiss?: () => void;
}

export function PerformanceAlert({ 
  threshold, 
  currentValue, 
  metric, 
  onDismiss 
}: PerformanceAlertProps) {
  if (currentValue <= threshold) {
    return null;
  }

  return (
    <View style={styles.alertContainer}>
      <Ionicons name="warning" size={20} color={colors.warning} />
      <Text style={styles.alertText}>
        {metric} is {currentValue}ms (threshold: {threshold}ms)
      </Text>
      {onDismiss && (
        <TouchableOpacity onPress={onDismiss} style={styles.dismissButton}>
          <Ionicons name="close" size={16} color={colors.gray600} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  floatingButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  floatingText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: spacing.lg,
    width: '90%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
  },
  closeButton: {
    padding: spacing.xs,
  },
  metricsContainer: {
    marginBottom: spacing.lg,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  metricLabel: {
    fontSize: typography.fontSize.md,
    color: colors.gray600,
  },
  metricValue: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  performanceBar: {
    backgroundColor: colors.gray100,
    borderRadius: 8,
    padding: spacing.md,
  },
  performanceIndicator: {
    alignItems: 'center',
  },
  performanceText: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },
  alertContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.warning}15`,
    padding: spacing.md,
    borderRadius: 8,
    marginVertical: spacing.sm,
  },
  alertText: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.warning,
    marginLeft: spacing.sm,
  },
  dismissButton: {
    padding: spacing.xs,
  },
});
