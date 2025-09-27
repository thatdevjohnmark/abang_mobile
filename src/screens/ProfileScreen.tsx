import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../api/supabase';
import { BodyText, Button, Card, Footnote, Headline, Title1 } from '../components/ui';
import { colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';

interface OperatorInfo {
  id: string;
  email: string;
  full_name: string;
}

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const navigation = useNavigation();
  const userRole = user?.profile?.role || 'passenger';
  const userName = user?.profile?.full_name || user?.email?.split('@')[0] || 'User';
  const userEmail = user?.email || 'No email';
  const [operatorInfo, setOperatorInfo] = useState<OperatorInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userRole === 'driver' && user?.profile?.operator_id) {
      loadOperatorInfo();
    }
  }, [userRole, user?.profile?.operator_id]);

  const loadOperatorInfo = async () => {
    if (!user?.profile?.operator_id) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, email, full_name')
        .eq('id', user.profile.operator_id)
        .eq('role', 'operator')
        .single();

      if (error) {
        console.error('Error loading operator info:', error);
        return;
      }

      setOperatorInfo(data);
    } catch (error) {
      console.error('Error loading operator info:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  const handleEditProfile = () => {
    navigation.navigate('EditProfile' as never);
  };

  const handleChangePassword = () => {
    navigation.navigate('ChangePassword' as never);
  };

  const handleTripHistory = () => {
    navigation.navigate('TripHistory' as never);
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>

      <View style={styles.content}>
        {/* Profile Info Card */}
        <Card style={styles.profileCard} padding="large">
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Ionicons 
                name={userRole === 'passenger' ? 'person-circle' : 
                      userRole === 'driver' ? 'car-sport' :
                      userRole === 'operator' ? 'business' : 'shield-checkmark'} 
                size={48} 
                color={colors.white} 
              />
            </View>
            <View style={styles.profileInfo}>
              <Title1 style={styles.userName}>{userName}</Title1>
              <BodyText style={styles.userEmail}>{userEmail}</BodyText>
              <View style={styles.roleBadge}>
                <Footnote style={styles.roleText}>
                  {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                </Footnote>
              </View>
            </View>
          </View>
        </Card>

        {/* Account Actions */}
        <Card style={styles.actionsCard} padding="large">
          <Headline style={styles.sectionTitle}>Account</Headline>
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.actionItem} onPress={handleEditProfile}>
              <View style={styles.actionLeft}>
                <Ionicons name="person-outline" size={20} color={colors.textPrimary} />
                <BodyText style={styles.actionText}>Edit Profile</BodyText>
              </View>
              <Ionicons name="chevron-forward-sharp" size={16} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionItem} onPress={handleChangePassword}>
              <View style={styles.actionLeft}>
                <Ionicons name="lock-closed-outline" size={20} color={colors.textPrimary} />
                <BodyText style={styles.actionText}>Change Password</BodyText>
              </View>
              <Ionicons name="chevron-forward-sharp" size={16} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionItem} onPress={handleTripHistory}>
              <View style={styles.actionLeft}>
                <Ionicons name="time-outline" size={20} color={colors.textPrimary} />
                <BodyText style={styles.actionText}>Trip History</BodyText>
              </View>
              <Ionicons name="chevron-forward-sharp" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </Card>

        {/* Debug Info for Drivers */}
        {userRole === 'driver' && (
          <Card style={styles.debugCard} padding="large">
            <Headline style={styles.sectionTitle}>Driver Debug Information</Headline>
            <View style={styles.infoItems}>
              <View style={styles.infoItem}>
                <BodyText style={styles.infoLabel}>Driver ID</BodyText>
                <BodyText style={styles.infoValue}>{user?.profile?.id || 'Not available'}</BodyText>
              </View>
              <View style={styles.infoItem}>
                <BodyText style={styles.infoLabel}>Operator ID</BodyText>
                <BodyText style={[styles.infoValue, !user?.profile?.operator_id && styles.errorText]}>
                  {user?.profile?.operator_id || 'NOT ASSIGNED'}
                </BodyText>
              </View>
              {operatorInfo ? (
                <>
                  <View style={styles.infoItem}>
                    <BodyText style={styles.infoLabel}>Operator Name</BodyText>
                    <BodyText style={styles.infoValue}>{operatorInfo.full_name || 'No name'}</BodyText>
                  </View>
                  <View style={styles.infoItem}>
                    <BodyText style={styles.infoLabel}>Operator Email</BodyText>
                    <BodyText style={styles.infoValue}>{operatorInfo.email}</BodyText>
                  </View>
                </>
              ) : user?.profile?.operator_id ? (
                <View style={styles.infoItem}>
                  <BodyText style={styles.infoLabel}>Operator Status</BodyText>
                  <BodyText style={styles.errorText}>Operator not found or invalid</BodyText>
                </View>
              ) : (
                <View style={styles.infoItem}>
                  <BodyText style={styles.infoLabel}>Status</BodyText>
                  <BodyText style={styles.errorText}>No operator assigned</BodyText>
                </View>
              )}
            </View>
            <Button
              title="Refresh Operator Info"
              onPress={loadOperatorInfo}
              variant="outline"
              size="small"
              style={styles.refreshButton}
              disabled={loading}
            />
          </Card>
        )}

        {/* App Info */}
        <Card style={styles.infoCard} padding="large">
          <Headline style={styles.sectionTitle}>App Information</Headline>
          <View style={styles.infoItems}>
            <View style={styles.infoItem}>
              <BodyText style={styles.infoLabel}>Version</BodyText>
              <BodyText style={styles.infoValue}>1.0.0</BodyText>
            </View>
            <View style={styles.infoItem}>
              <BodyText style={styles.infoLabel}>Build</BodyText>
              <BodyText style={styles.infoValue}>Development</BodyText>
            </View>
          </View>
        </Card>

        {/* Sign Out Button */}
        <Button
          title="Sign Out"
          onPress={handleSignOut}
          variant="destructive"
          icon="log-out-outline"
          fullWidth
          style={styles.signOutButton}
        />
      </View>
    </ScrollView>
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
  profileCard: {
    marginBottom: spacing.lg,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  userEmail: {
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  roleBadge: {
    backgroundColor: colors.systemBlue,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  roleText: {
    color: colors.white,
    fontWeight: typography.fontWeight.semibold,
  },
  sectionTitle: {
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  actionsCard: {
    marginBottom: spacing.lg,
  },
  actionButtons: {
    marginTop: spacing.md,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.gray2,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    marginLeft: spacing.sm,
    color: colors.textPrimary,
  },
  infoCard: {
    marginBottom: spacing.lg,
  },
  infoItems: {
    marginTop: spacing.md,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  infoLabel: {
    color: colors.textSecondary,
  },
  infoValue: {
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
  },
  signOutButton: {
    marginTop: spacing.lg,
  },
  debugCard: {
    marginBottom: spacing.lg,
    borderColor: colors.systemOrange,
    borderWidth: 1,
  },
  errorText: {
    color: colors.systemRed,
    fontWeight: typography.fontWeight.semibold,
  },
  refreshButton: {
    marginTop: spacing.md,
  },
});