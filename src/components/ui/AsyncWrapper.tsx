import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../config/theme';
import { EmptyState, ErrorState, LoadingState } from './ErrorStates';

interface AsyncWrapperProps {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyIcon?: string;
  onRetry?: () => void;
  onEmptyAction?: () => void;
  emptyActionText?: string;
  children: ReactNode;
  loadingMessage?: string;
  errorTitle?: string;
  style?: any;
}

/**
 * Wrapper component that handles loading, error, and empty states
 */
export function AsyncWrapper({
  loading = false,
  error = null,
  empty = false,
  emptyTitle = 'No data available',
  emptyMessage = 'There\'s nothing to show here yet.',
  emptyIcon = 'document-outline',
  onRetry,
  onEmptyAction,
  emptyActionText,
  children,
  loadingMessage = 'Loading...',
  errorTitle = 'Something went wrong',
  style
}: AsyncWrapperProps) {
  // Show loading state
  if (loading) {
    return (
      <View style={[styles.container, style]}>
        <LoadingState message={loadingMessage} />
      </View>
    );
  }

  // Show error state
  if (error) {
    return (
      <View style={[styles.container, style]}>
        <ErrorState
          title={errorTitle}
          message={error}
          onRetry={onRetry}
        />
      </View>
    );
  }

  // Show empty state
  if (empty) {
    return (
      <View style={[styles.container, style]}>
        <EmptyState
          title={emptyTitle}
          message={emptyMessage}
          iconName={emptyIcon as any}
          actionText={emptyActionText}
          onAction={onEmptyAction}
        />
      </View>
    );
  }

  // Show content
  return <View style={[styles.content, style]}>{children}</View>;
}

interface AsyncListWrapperProps extends AsyncWrapperProps {
  data: any[];
  renderItem: (item: any, index: number) => ReactNode;
  keyExtractor?: (item: any, index: number) => string;
  ListEmptyComponent?: ReactNode;
  ListLoadingComponent?: ReactNode;
  ListErrorComponent?: ReactNode;
}

/**
 * Specialized wrapper for lists with async data
 */
export function AsyncListWrapper({
  data,
  renderItem,
  keyExtractor,
  loading,
  error,
  onRetry,
  ListEmptyComponent,
  ListLoadingComponent,
  ListErrorComponent,
  ...props
}: AsyncListWrapperProps) {
  // Show loading state
  if (loading) {
    return ListLoadingComponent || (
      <View style={styles.container}>
        <LoadingState message="Loading items..." />
      </View>
    );
  }

  // Show error state
  if (error) {
    return ListErrorComponent || (
      <View style={styles.container}>
        <ErrorState
          title="Failed to load items"
          message={error}
          onRetry={onRetry}
        />
      </View>
    );
  }

  // Show empty state
  if (!data || data.length === 0) {
    return ListEmptyComponent || (
      <View style={styles.container}>
        <EmptyState
          title="No items found"
          message="There are no items to display at the moment."
          iconName="list-outline"
        />
      </View>
    );
  }

  // Render list items
  return (
    <View style={styles.content}>
      {data.map((item, index) => (
        <View key={keyExtractor ? keyExtractor(item, index) : index}>
          {renderItem(item, index)}
        </View>
      ))}
    </View>
  );
}

interface AsyncMapWrapperProps extends AsyncWrapperProps {
  mapComponent: ReactNode;
  showMapControls?: boolean;
  mapControls?: ReactNode;
}

/**
 * Specialized wrapper for map components
 */
export function AsyncMapWrapper({
  loading,
  error,
  onRetry,
  mapComponent,
  showMapControls = true,
  mapControls,
  ...props
}: AsyncMapWrapperProps) {
  // Show loading state
  if (loading) {
    return (
      <View style={styles.container}>
        <LoadingState 
          message="Loading map..." 
          iconName="map"
        />
      </View>
    );
  }

  // Show error state
  if (error) {
    return (
      <View style={styles.container}>
        <ErrorState
          title="Map Error"
          message={error}
          onRetry={onRetry}
          retryText="Retry"
          iconName="map"
        />
      </View>
    );
  }

  // Show map with controls
  return (
    <View style={styles.mapContainer}>
      {mapComponent}
      {showMapControls && mapControls && (
        <View style={styles.mapControls}>
          {mapControls}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  content: {
    flex: 1,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  mapControls: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    flexDirection: 'column',
    gap: spacing.sm,
  },
});
