import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, spacing, typography } from '../../config/theme';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryText?: string;
  showIcon?: boolean;
  iconName?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
}

export function ErrorState({ 
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
  retryText = 'Try Again',
  showIcon = true,
  iconName = 'alert-circle',
  iconColor = colors.error
}: ErrorStateProps) {
  return (
    <View style={styles.container}>
      {showIcon && (
        <View style={styles.iconContainer}>
          <Ionicons name={iconName} size={48} color={iconColor} />
        </View>
      )}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
          <Ionicons name="refresh" size={20} color="white" />
          <Text style={styles.retryText}>{retryText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

interface NetworkErrorProps {
  onRetry?: () => void;
  message?: string;
}

export function NetworkError({ 
  onRetry, 
  message = 'Unable to connect to the server. Please check your internet connection.' 
}: NetworkErrorProps) {
  return (
    <ErrorState
      title="Connection Error"
      message={message}
      onRetry={onRetry}
      retryText="Retry Connection"
      iconName="wifi-off"
      iconColor={colors.warning}
    />
  );
}

interface LocationErrorProps {
  onRetry?: () => void;
  onSettings?: () => void;
  message?: string;
}

export function LocationError({ 
  onRetry, 
  onSettings,
  message = 'Location access is required for this feature.' 
}: LocationErrorProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name="location-off" size={48} color={colors.warning} />
      </View>
      <Text style={styles.title}>Location Access Required</Text>
      <Text style={styles.message}>{message}</Text>
      <View style={styles.buttonContainer}>
        {onRetry && (
          <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
            <Ionicons name="refresh" size={20} color="white" />
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        )}
        {onSettings && (
          <TouchableOpacity style={styles.settingsButton} onPress={onSettings}>
            <Ionicons name="settings" size={20} color={colors.primary} />
            <Text style={styles.settingsText}>Open Settings</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

interface EmptyStateProps {
  title?: string;
  message?: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  actionText?: string;
  onAction?: () => void;
}

export function EmptyState({ 
  title = 'No data available',
  message = 'There\'s nothing to show here yet.',
  iconName = 'document-outline',
  iconColor = colors.gray500,
  actionText,
  onAction
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name={iconName} size={48} color={iconColor} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionText && onAction && (
        <TouchableOpacity style={styles.actionButton} onPress={onAction}>
          <Text style={styles.actionText}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

interface InlineErrorProps {
  message: string;
  onDismiss?: () => void;
  type?: 'error' | 'warning' | 'info';
}

export function InlineError({ 
  message, 
  onDismiss, 
  type = 'error' 
}: InlineErrorProps) {
  const getIconName = () => {
    switch (type) {
      case 'warning': return 'warning';
      case 'info': return 'information-circle';
      default: return 'alert-circle';
    }
  };

  const getIconColor = () => {
    switch (type) {
      case 'warning': return colors.warning;
      case 'info': return colors.primary;
      default: return colors.error;
    }
  };

  return (
    <View style={[styles.inlineContainer, { backgroundColor: `${getIconColor()}15` }]}>
      <Ionicons name={getIconName()} size={20} color={getIconColor()} />
      <Text style={[styles.inlineMessage, { color: getIconColor() }]}>{message}</Text>
      {onDismiss && (
        <TouchableOpacity onPress={onDismiss} style={styles.dismissButton}>
          <Ionicons name="close" size={16} color={getIconColor()} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  iconContainer: {
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  message: {
    fontSize: typography.fontSize.md,
    color: colors.gray600,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
  },
  retryText: {
    color: 'white',
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    marginLeft: spacing.sm,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
  },
  settingsText: {
    color: colors.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    marginLeft: spacing.sm,
  },
  actionButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
  },
  actionText: {
    color: 'white',
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },
  inlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 8,
    marginVertical: spacing.sm,
  },
  inlineMessage: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    marginLeft: spacing.sm,
  },
  dismissButton: {
    padding: spacing.xs,
  },
});
