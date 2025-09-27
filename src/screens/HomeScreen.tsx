import React from 'react';
import {
    StyleSheet,
    View
} from 'react-native';
import { BodyText, Card, Title1 } from '../components/ui';
import UnifiedMapView from '../components/UnifiedMapView';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';

export default function HomeScreen() {
  const { user, loading } = useAuth();
  const userRole = user?.profile?.role || 'passenger';
  const userName = user?.profile?.full_name || user?.email?.split('@')[0] || 'User';

  // Show loading state while auth is initializing
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <BodyText>Loading...</BodyText>
      </View>
    );
  }



  const renderRoleBasedContent = () => {
    switch (userRole) {
      case 'passenger':
        // Passenger content is now handled by PassengerHomeScreen in the Home tab
        return null;

      case 'driver':
        // Driver content is now handled by DriverDashboard in the Home tab
        return null;

      case 'operator':
        return (
          <View style={styles.fullScreenMapContainer}>
            <UnifiedMapView />
          </View>
        );

      case 'admin':
        return (
          <View style={styles.fullScreenMapContainer}>
            <UnifiedMapView />
          </View>
        );

      default:
        return (
          <Card style={styles.welcomeCard} padding="large">
            <Title1 style={styles.welcomeTitle}>Welcome to Abang!</Title1>
            <BodyText style={styles.welcomeSubtitle}>Your role is being determined...</BodyText>
          </Card>
        );
    }
  };

  return (
    <View style={styles.container}>
      {renderRoleBasedContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
  },
  passengerContainer: {
    flex: 1,
  },
  welcomeCard: {
    marginBottom: spacing.lg,
  },
  welcomeHeader: {
    alignItems: 'center',
  },
  welcomeTitle: {
    color: colors.systemBlue,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  welcomeSubtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  sectionTitle: {
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  quickActions: {
    marginBottom: spacing.lg,
  },
  actionButtons: {
    marginTop: spacing.md,
  },
  statusCard: {
    marginBottom: spacing.lg,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.md,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: typography.fontSize.largeTitle,
    fontWeight: typography.fontWeight.bold,
    color: colors.systemBlue,
  },
  statLabel: {
    fontSize: typography.fontSize.footnote,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  mapCard: {
    marginBottom: spacing.lg,
    overflow: 'hidden',
    flex: 1,
  },
  mapHeader: {
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
  mapSubtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: spacing.xs,
  },
  mapContainer: {
    height: 400,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  fullScreenMapContainer: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  passengerFullScreenContainer: {
    flex: 1,
    backgroundColor: colors.surface,
    width: '100%',
    height: '100%',
  },
  fullScreenMap: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },

});
