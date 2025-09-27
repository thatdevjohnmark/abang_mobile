import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { BodyText, Button, Card, Title1 } from './ui';

interface TripDetails {
  title: string;
  subtitle: string;
  details: Record<string, string>;
  last_updated: string;
}

interface TripDetailsModalProps {
  visible: boolean;
  tripDetails: TripDetails | null;
  onClose: () => void;
  onJoinTrip?: (tripId: string) => void;
  onLeaveTrip?: (tripId: string) => void;
  userRole?: string;
  isPassengerOnTrip?: boolean;
}

export default function TripDetailsModal({
  visible,
  tripDetails,
  onClose,
  onJoinTrip,
  onLeaveTrip,
  userRole = 'passenger',
  isPassengerOnTrip = false
}: TripDetailsModalProps) {
  if (!tripDetails) return null;

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
      case 'available':
      case 'online':
        return colors.success;
      case 'in_use':
      case 'onboard':
        return colors.warning;
      case 'maintenance':
      case 'offline':
      case 'cancelled':
        return colors.error;
      default:
        return colors.primary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
      case 'available':
      case 'online':
        return 'checkmark-circle';
      case 'in_use':
      case 'onboard':
        return 'time';
      case 'maintenance':
      case 'offline':
        return 'close-circle';
      case 'cancelled':
        return 'alert-circle';
      default:
        return 'information-circle';
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Title1 style={styles.headerTitle}>Trip Details</Title1>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Trip Header Card */}
          <Card style={styles.headerCard} padding="medium">
            <View style={styles.tripHeader}>
              <View style={styles.tripTitleContainer}>
                <Title1 style={styles.tripTitle}>{tripDetails.title}</Title1>
                <BodyText style={styles.tripSubtitle}>{tripDetails.subtitle}</BodyText>
              </View>
              
              {/* Status Indicator */}
              {tripDetails.details.Status && (
                <View style={styles.statusContainer}>
                  <Ionicons 
                    name={getStatusIcon(tripDetails.details.Status)} 
                    size={20} 
                    color={getStatusColor(tripDetails.details.Status)} 
                  />
                  <BodyText style={[
                    styles.statusText, 
                    { color: getStatusColor(tripDetails.details.Status) }
                  ]}>
                    {tripDetails.details.Status}
                  </BodyText>
                </View>
              )}
            </View>
          </Card>

          {/* Trip Information */}
          <Card style={styles.detailsCard} padding="medium">
            <Title1 style={styles.sectionTitle}>Trip Information</Title1>
            
            {Object.entries(tripDetails.details).map(([key, value]) => (
              <View key={key} style={styles.detailRow}>
                <BodyText style={styles.detailLabel}>{key}:</BodyText>
                <BodyText style={styles.detailValue}>{value}</BodyText>
              </View>
            ))}
          </Card>

          {/* Route Information (if available) */}
          {tripDetails.details.Route && (
            <Card style={styles.routeCard} padding="medium">
              <Title1 style={styles.sectionTitle}>Route Details</Title1>
              <View style={styles.routeInfo}>
                <View style={styles.routePoint}>
                  <Ionicons name="location" size={16} color={colors.success} />
                  <BodyText style={styles.routeText}>
                    From: {tripDetails.details.Route.split(' to ')[0] || 'Unknown'}
                  </BodyText>
                </View>
                <View style={styles.routePoint}>
                  <Ionicons name="flag" size={16} color={colors.error} />
                  <BodyText style={styles.routeText}>
                    To: {tripDetails.details.Route.split(' to ')[1] || 'Unknown'}
                  </BodyText>
                </View>
              </View>
            </Card>
          )}

          {/* Vehicle Information (if available) */}
          {(tripDetails.details.Vehicle || tripDetails.details['Vehicle Type']) && (
            <Card style={styles.vehicleCard} padding="medium">
              <Title1 style={styles.sectionTitle}>Vehicle Information</Title1>
              {tripDetails.details.Vehicle && (
                <View style={styles.detailRow}>
                  <BodyText style={styles.detailLabel}>Vehicle:</BodyText>
                  <BodyText style={styles.detailValue}>{tripDetails.details.Vehicle}</BodyText>
                </View>
              )}
              {tripDetails.details['Vehicle Type'] && (
                <View style={styles.detailRow}>
                  <BodyText style={styles.detailLabel}>Type:</BodyText>
                  <BodyText style={styles.detailValue}>{tripDetails.details['Vehicle Type']}</BodyText>
                </View>
              )}
              {tripDetails.details.Passengers && (
                <View style={styles.detailRow}>
                  <BodyText style={styles.detailLabel}>Passengers:</BodyText>
                  <BodyText style={styles.detailValue}>{tripDetails.details.Passengers}</BodyText>
                </View>
              )}
            </Card>
          )}

          {/* Last Updated */}
          <Card style={styles.updateCard} padding="small">
            <View style={styles.updateInfo}>
              <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
              <BodyText style={styles.updateText}>
                Last updated {formatTimeAgo(tripDetails.last_updated)}
              </BodyText>
            </View>
          </Card>
        </ScrollView>

        {/* Action Buttons */}
        {userRole === 'passenger' && tripDetails.details.tripId && (
          <View style={styles.actionContainer}>
            {isPassengerOnTrip ? (
              <Button
                title="Leave Trip"
                onPress={() => {
                  const tripId = tripDetails.details.tripId;
                  if (tripId && onLeaveTrip) {
                    onLeaveTrip(tripId);
                  }
                }}
                variant="secondary"
                style={styles.actionButton}
              />
            ) : (
              <Button
                title="Join Trip"
                onPress={() => {
                  const tripId = tripDetails.details.tripId;
                  if (tripId && onJoinTrip) {
                    onJoinTrip(tripId);
                  }
                }}
                style={styles.actionButton}
              />
            )}
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
  closeButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: spacing.md,
  },
  headerCard: {
    marginBottom: spacing.md,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tripTitleContainer: {
    flex: 1,
  },
  tripTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  tripSubtitle: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    marginLeft: spacing.xs,
  },
  detailsCard: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  detailLabel: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
    flex: 1,
  },
  detailValue: {
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  routeCard: {
    marginBottom: spacing.md,
  },
  routeInfo: {
    gap: spacing.sm,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  routeText: {
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  vehicleCard: {
    marginBottom: spacing.md,
  },
  updateCard: {
    marginBottom: spacing.lg,
  },
  updateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  updateText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  actionContainer: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  actionButton: {
    width: '100%',
  },
});
