import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../api/supabase';
import { BodyText, Card, Heading2 } from '../components/ui';
import { borderRadius, colors, spacing, typography } from '../config/theme';
import { useAuth } from '../hooks/useAuth';

export default function ChangePasswordScreen({ navigation }: any) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }

    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (formData.newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.newPassword)) {
      newErrors.newPassword = 'Password must contain uppercase, lowercase, and number';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (formData.currentPassword === formData.newPassword) {
      newErrors.newPassword = 'New password must be different from current password';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChangePassword = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      // First, verify the current password by attempting to sign in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user?.email || '',
        password: formData.currentPassword,
      });

      if (signInError) {
        setErrors({ currentPassword: 'Current password is incorrect' });
        return;
      }

      // Update the password
      const { error: updateError } = await supabase.auth.updateUser({
        password: formData.newPassword,
      });

      if (updateError) {
        console.error('Error updating password:', updateError);
        Alert.alert('Error', 'Failed to update password. Please try again.');
        return;
      }

      Alert.alert(
        'Success',
        'Password updated successfully!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Error changing password:', error);
      Alert.alert('Error', 'Failed to update password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Discard Changes',
      'Are you sure you want to discard your changes?',
      [
        { text: 'Keep Editing', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
    setShowPasswords({
      ...showPasswords,
      [field]: !showPasswords[field],
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* iOS-style Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel} style={styles.headerButton}>
          <BodyText style={styles.headerButtonText}>Cancel</BodyText>
        </TouchableOpacity>
        <Heading2 style={styles.headerTitle}>Change Password</Heading2>
        <TouchableOpacity onPress={handleChangePassword} style={styles.headerButton} disabled={loading}>
          <BodyText style={loading ? styles.headerButtonDisabled : styles.headerButtonText}>
            {loading ? 'Updating...' : 'Update'}
          </BodyText>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>

          {/* Security Notice */}
          <Card style={styles.noticeCard} padding="medium">
            <View style={styles.noticeHeader}>
              <Ionicons name="shield-checkmark" size={20} color={colors.warning} />
              <BodyText style={styles.noticeTitle}>Security Notice</BodyText>
            </View>
            <BodyText style={styles.noticeText}>
              For your security, you'll need to enter your current password to change it.
              Choose a strong password with at least 6 characters including uppercase, lowercase, and numbers.
            </BodyText>
          </Card>

          {/* Password Form */}
          <Card style={styles.formCard} padding="large">
            {/* Current Password */}
            <View style={styles.inputGroup}>
              <BodyText style={styles.label}>Current Password *</BodyText>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={[styles.passwordInput, errors.currentPassword && styles.inputError]}
                  value={formData.currentPassword}
                  onChangeText={(text) => {
                    setFormData({ ...formData, currentPassword: text });
                    if (errors.currentPassword) {
                      setErrors({ ...errors, currentPassword: '' });
                    }
                  }}
                  placeholder="Enter your current password"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPasswords.current}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => togglePasswordVisibility('current')}
                >
                  <Ionicons
                    name={showPasswords.current ? 'eye-off' : 'eye'}
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
              {errors.currentPassword && (
                <BodyText style={styles.errorText}>{errors.currentPassword}</BodyText>
              )}
            </View>

            {/* New Password */}
            <View style={styles.inputGroup}>
              <BodyText style={styles.label}>New Password *</BodyText>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={[styles.passwordInput, errors.newPassword && styles.inputError]}
                  value={formData.newPassword}
                  onChangeText={(text) => {
                    setFormData({ ...formData, newPassword: text });
                    if (errors.newPassword) {
                      setErrors({ ...errors, newPassword: '' });
                    }
                  }}
                  placeholder="Enter your new password"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPasswords.new}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => togglePasswordVisibility('new')}
                >
                  <Ionicons
                    name={showPasswords.new ? 'eye-off' : 'eye'}
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
              {errors.newPassword && (
                <BodyText style={styles.errorText}>{errors.newPassword}</BodyText>
              )}
            </View>

            {/* Confirm New Password */}
            <View style={styles.inputGroup}>
              <BodyText style={styles.label}>Confirm New Password *</BodyText>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={[styles.passwordInput, errors.confirmPassword && styles.inputError]}
                  value={formData.confirmPassword}
                  onChangeText={(text) => {
                    setFormData({ ...formData, confirmPassword: text });
                    if (errors.confirmPassword) {
                      setErrors({ ...errors, confirmPassword: '' });
                    }
                  }}
                  placeholder="Confirm your new password"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPasswords.confirm}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => togglePasswordVisibility('confirm')}
                >
                  <Ionicons
                    name={showPasswords.confirm ? 'eye-off' : 'eye'}
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
              {errors.confirmPassword && (
                <BodyText style={styles.errorText}>{errors.confirmPassword}</BodyText>
              )}
            </View>

            {/* Password Requirements */}
            <View style={styles.requirementsContainer}>
              <BodyText style={styles.requirementsTitle}>Password Requirements:</BodyText>
              <View style={styles.requirementItem}>
                <Ionicons
                  name={formData.newPassword.length >= 6 ? 'checkmark-circle' : 'ellipse-outline'}
                  size={16}
                  color={formData.newPassword.length >= 6 ? colors.success : colors.textSecondary}
                />
                <BodyText style={styles.requirementText}>At least 6 characters</BodyText>
              </View>
              <View style={styles.requirementItem}>
                <Ionicons
                  name={/(?=.*[a-z])/.test(formData.newPassword) ? 'checkmark-circle' : 'ellipse-outline'}
                  size={16}
                  color={/(?=.*[a-z])/.test(formData.newPassword) ? colors.success : colors.textSecondary}
                />
                <BodyText style={styles.requirementText}>One lowercase letter</BodyText>
              </View>
              <View style={styles.requirementItem}>
                <Ionicons
                  name={/(?=.*[A-Z])/.test(formData.newPassword) ? 'checkmark-circle' : 'ellipse-outline'}
                  size={16}
                  color={/(?=.*[A-Z])/.test(formData.newPassword) ? colors.success : colors.textSecondary}
                />
                <BodyText style={styles.requirementText}>One uppercase letter</BodyText>
              </View>
              <View style={styles.requirementItem}>
                <Ionicons
                  name={/(?=.*\d)/.test(formData.newPassword) ? 'checkmark-circle' : 'ellipse-outline'}
                  size={16}
                  color={/(?=.*\d)/.test(formData.newPassword) ? colors.success : colors.textSecondary}
                />
                <BodyText style={styles.requirementText}>One number</BodyText>
              </View>
            </View>
          </Card>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.gray200,
  },
  headerButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  headerButtonText: {
    fontSize: typography.fontSize.md,
    color: colors.primary,
    fontWeight: typography.fontWeight.medium,
  },
  headerButtonDisabled: {
    color: colors.textSecondary,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
  },
  noticeCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.warning + '10',
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  noticeTitle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.warning,
    marginLeft: spacing.sm,
  },
  noticeText: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
  formCard: {
    marginBottom: spacing.lg,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.gray100,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  inputError: {
    borderColor: colors.error,
  },
  eyeButton: {
    padding: spacing.sm,
  },
  errorText: {
    color: colors.error,
    fontSize: typography.fontSize.sm,
    marginTop: spacing.xs,
  },
  requirementsContainer: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.sm,
  },
  requirementsTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  requirementText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
  },
});
