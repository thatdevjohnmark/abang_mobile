import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const { hasPermission: notificationPermission, sendSystemAlert } = useNotifications();
  
  const [notificationsEnabled, setNotificationsEnabled] = useState(notificationPermission);
  const [locationSharingEnabled, setLocationSharingEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [autoStartTrips, setAutoStartTrips] = useState(false);

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
  };

  const handleTestNotification = () => {
    sendSystemAlert('This is a test notification from your settings.');
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will clear all cached data. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: () => {
          // Clear cache logic here
          Alert.alert('Success', 'Cache cleared successfully.');
        }},
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => {
          // Delete account logic here
          Alert.alert('Account Deleted', 'Your account has been deleted.');
        }},
      ]
    );
  };

  const renderSettingItem = (
    title: string,
    subtitle: string,
    icon: string,
    onPress?: () => void,
    rightElement?: React.ReactNode
  ) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} disabled={!onPress}>
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>
          <Ionicons name={icon as any} size={24} color={colors.primary} />
        </View>
        <View style={styles.settingContent}>
          <Text style={styles.settingTitle}>{title}</Text>
          <Text style={styles.settingSubtitle}>{subtitle}</Text>
        </View>
      </View>
      {rightElement || (onPress && (
        <Ionicons name="chevron-forward" size={20} color={colors.gray4} />
      ))}
    </TouchableOpacity>
  );

  const renderSwitchItem = (
    title: string,
    subtitle: string,
    icon: string,
    value: boolean,
    onValueChange: (value: boolean) => void
  ) => (
    <View style={styles.settingItem}>
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>
          <Ionicons name={icon as any} size={24} color={colors.primary} />
        </View>
        <View style={styles.settingContent}>
          <Text style={styles.settingTitle}>{title}</Text>
          <Text style={styles.settingSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.gray3, true: colors.primary + '40' }}
        thumbColor={value ? colors.primary : colors.gray4}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
        <Text style={styles.headerSubtitle}>
          Manage your preferences and account
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile</Text>
          <View style={styles.profileCard}>
            <View style={styles.profileInfo}>
              <View style={styles.profileIcon}>
                <Ionicons name="person" size={32} color={colors.primary} />
              </View>
              <View style={styles.profileDetails}>
                <Text style={styles.profileName}>
                  {user?.profile?.full_name || 'User'}
                </Text>
                <Text style={styles.profileEmail}>
                  {user?.profile?.email || 'No email'}
                </Text>
                <Text style={styles.profileRole}>
                  {user?.profile?.role?.toUpperCase() || 'USER'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          {renderSwitchItem(
            'Push Notifications',
            'Receive notifications about trips and updates',
            'notifications',
            notificationsEnabled,
            setNotificationsEnabled
          )}
          {renderSwitchItem(
            'Location Sharing',
            'Share your location with drivers/passengers',
            'location',
            locationSharingEnabled,
            setLocationSharingEnabled
          )}
          {renderSwitchItem(
            'Dark Mode',
            'Use dark theme throughout the app',
            'moon',
            darkModeEnabled,
            setDarkModeEnabled
          )}
          {user?.profile?.role === 'driver' && renderSwitchItem(
            'Auto Start Trips',
            'Automatically start trips when vehicle is selected',
            'play-circle',
            autoStartTrips,
            setAutoStartTrips
          )}
        </View>

        {/* App Settings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          {renderSettingItem(
            'Test Notification',
            'Send a test notification',
            'send',
            handleTestNotification
          )}
          {renderSettingItem(
            'Clear Cache',
            'Clear all cached data',
            'trash',
            handleClearCache
          )}
          {renderSettingItem(
            'About',
            'App version and information',
            'information-circle',
            () => Alert.alert('About', 'Abang Mobile v1.0.0\nTransportation Management System')
          )}
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          {renderSettingItem(
            'Edit Profile',
            'Update your personal information',
            'person-circle',
            () => Alert.alert('Coming Soon', 'Profile editing will be available soon!')
          )}
          {renderSettingItem(
            'Change Password',
            'Update your account password',
            'lock-closed',
            () => Alert.alert('Coming Soon', 'Password change will be available soon!')
          )}
          {renderSettingItem(
            'Privacy Policy',
            'Read our privacy policy',
            'shield-checkmark',
            () => Alert.alert('Privacy Policy', 'Privacy policy content here...')
          )}
          {renderSettingItem(
            'Terms of Service',
            'Read our terms of service',
            'document-text',
            () => Alert.alert('Terms of Service', 'Terms of service content here...')
          )}
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Danger Zone</Text>
          {renderSettingItem(
            'Sign Out',
            'Sign out of your account',
            'log-out',
            handleSignOut
          )}
          {renderSettingItem(
            'Delete Account',
            'Permanently delete your account',
            'trash',
            handleDeleteAccount
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Abang Mobile v1.0.0
          </Text>
          <Text style={styles.footerText}>
            Transportation Management System
          </Text>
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
  profileCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  profileEmail: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  profileRole: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.primary,
    backgroundColor: colors.primary + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xs,
    padding: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.gray2,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: typography.fontSize.body,
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  settingSubtitle: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    marginTop: spacing.lg,
  },
  footerText: {
    fontSize: typography.fontSize.caption1,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
});
