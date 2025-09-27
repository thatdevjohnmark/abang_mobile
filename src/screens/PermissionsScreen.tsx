import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { colors, spacing, typography } from '../config/theme';
import { Button, Card, Heading1, Heading2, BodyText, StatusIndicator } from '../components/ui';

interface PermissionsScreenProps {
  onComplete: () => void;
  onSkip: () => void;
}

interface Permission {
  id: string;
  title: string;
  description: string;
  icon: string;
  required: boolean;
  granted: boolean;
}

export default function PermissionsScreen({ onComplete, onSkip }: PermissionsScreenProps) {
  const [permissions, setPermissions] = useState<Permission[]>([
    {
      id: 'location',
      title: 'Location Access',
      description: 'Required to find nearby vehicles and track your journey',
      icon: '📍',
      required: true,
      granted: false,
    },
    {
      id: 'notifications',
      title: 'Notifications',
      description: 'Get updates about your ride, driver arrival, and trip status',
      icon: '🔔',
      required: false,
      granted: false,
    },
    {
      id: 'camera',
      title: 'Camera Access',
      description: 'Take photos for profile pictures and document issues',
      icon: '📷',
      required: false,
      granted: false,
    },
  ]);

  const requestPermission = async (permissionId: string) => {
    try {
      let granted = false;

      switch (permissionId) {
        case 'location':
          // For now, we'll simulate location permission
          // In a real app, you'd use expo-location or react-native-permissions
          granted = true;
          break;
        case 'notifications':
          // For now, we'll simulate notification permission
          // In a real app, you'd use expo-notifications
          granted = true;
          break;
        case 'camera':
          // For now, we'll simulate camera permission
          // In a real app, you'd use expo-camera
          granted = true;
          break;
      }

      if (granted) {
        setPermissions(prev =>
          prev.map(p =>
            p.id === permissionId ? { ...p, granted: true } : p
          )
        );
      } else {
        Alert.alert(
          'Permission Required',
          'This permission is needed for the app to function properly. You can enable it in Settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]
        );
      }
    } catch (error) {
      console.error('Error requesting permission:', error);
      Alert.alert('Error', 'Failed to request permission. Please try again.');
    }
  };

  const handleContinue = () => {
    const requiredPermissions = permissions.filter(p => p.required);
    const grantedRequired = requiredPermissions.filter(p => p.granted);

    if (grantedRequired.length === requiredPermissions.length) {
      onComplete();
    } else {
      Alert.alert(
        'Required Permissions',
        'Please grant all required permissions to continue using the app.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleSkip = () => {
    Alert.alert(
      'Skip Permissions?',
      'Some features may not work properly without these permissions. You can enable them later in Settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Skip', onPress: onSkip },
      ]
    );
  };

  const renderPermission = (permission: Permission) => (
    <Card key={permission.id} style={styles.permissionCard} padding="medium">
      <View style={styles.permissionContent}>
        <View style={styles.permissionInfo}>
          <View style={styles.permissionIcon}>
            <Heading1 style={styles.iconText}>{permission.icon}</Heading1>
          </View>
          <View style={styles.permissionText}>
            <Heading2 style={styles.permissionTitle}>
              {permission.title}
              {permission.required && <BodyText style={styles.required}> *</BodyText>}
            </Heading2>
            <BodyText style={styles.permissionDescription}>
              {permission.description}
            </BodyText>
          </View>
        </View>
        
        <View style={styles.permissionAction}>
          {permission.granted ? (
            <StatusIndicator status="success" size="medium" label="Granted" />
          ) : (
            <Button
              title="Allow"
              onPress={() => requestPermission(permission.id)}
              variant="outline"
              size="small"
            />
          )}
        </View>
      </View>
    </Card>
  );

  const requiredPermissionsGranted = permissions
    .filter(p => p.required)
    .every(p => p.granted);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Heading1 style={styles.title}>App Permissions</Heading1>
        <BodyText style={styles.subtitle}>
          Grant permissions to enable all features and ensure the best experience
        </BodyText>
      </View>

      <View style={styles.permissionsList}>
        {permissions.map(renderPermission)}
      </View>

      <View style={styles.actionContainer}>
        <Button
          title="Continue"
          onPress={handleContinue}
          fullWidth
          disabled={!requiredPermissionsGranted}
          style={styles.continueButton}
        />
        
        <Button
          title="Skip for Now"
          onPress={handleSkip}
          variant="ghost"
          size="small"
          style={styles.skipButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  header: {
    alignItems: 'center',
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.sm,
    color: colors.textPrimary,
  },
  subtitle: {
    textAlign: 'center',
    color: colors.textSecondary,
    lineHeight: 22,
  },
  permissionsList: {
    flex: 1,
    paddingVertical: spacing.lg,
  },
  permissionCard: {
    marginBottom: spacing.md,
  },
  permissionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  permissionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  permissionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  iconText: {
    fontSize: 24,
  },
  permissionText: {
    flex: 1,
  },
  permissionTitle: {
    marginBottom: spacing.xs,
    color: colors.textPrimary,
  },
  required: {
    color: colors.error,
  },
  permissionDescription: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
  permissionAction: {
    marginLeft: spacing.md,
  },
  actionContainer: {
    paddingBottom: spacing.xxl,
  },
  continueButton: {
    marginBottom: spacing.md,
  },
  skipButton: {
    alignSelf: 'center',
  },
});
