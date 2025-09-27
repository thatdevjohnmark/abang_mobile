import { Alert } from 'react-native';

export interface ErrorInfo {
  code: string;
  message: string;
  details?: any;
  timestamp: number;
  userId?: string;
  context?: string;
}

export interface ErrorAction {
  title: string;
  onPress: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

class ErrorService {
  private errorLog: ErrorInfo[] = [];
  private maxLogSize = 100;

  logError(error: Error | string, context?: string, details?: any) {
    const errorInfo: ErrorInfo = {
      code: this.getErrorCode(error),
      message: this.getErrorMessage(error),
      details,
      timestamp: Date.now(),
      context,
    };

    this.errorLog.unshift(errorInfo);
    
    // Keep only the most recent errors
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(0, this.maxLogSize);
    }

    console.error('Error logged:', errorInfo);
  }

  private getErrorCode(error: Error | string): string {
    if (typeof error === 'string') {
      return 'UNKNOWN_ERROR';
    }
    
    // Map common error types to codes
    if (error.message.includes('Network')) return 'NETWORK_ERROR';
    if (error.message.includes('Permission')) return 'PERMISSION_ERROR';
    if (error.message.includes('Location')) return 'LOCATION_ERROR';
    if (error.message.includes('Authentication')) return 'AUTH_ERROR';
    if (error.message.includes('Database')) return 'DATABASE_ERROR';
    if (error.message.includes('Timeout')) return 'TIMEOUT_ERROR';
    
    return 'UNKNOWN_ERROR';
  }

  private getErrorMessage(error: Error | string): string {
    if (typeof error === 'string') {
      return error;
    }
    return error.message || 'An unknown error occurred';
  }

  showError(
    error: Error | string,
    context?: string,
    actions?: ErrorAction[],
    details?: any
  ) {
    this.logError(error, context, details);

    const message = this.getErrorMessage(error);
    const code = this.getErrorCode(error);

    // Create alert buttons
    const alertButtons = actions || [
      { title: 'OK', onPress: () => {} }
    ];

    Alert.alert(
      this.getErrorTitle(code),
      message,
      alertButtons,
      { cancelable: true }
    );
  }

  private getErrorTitle(code: string): string {
    switch (code) {
      case 'NETWORK_ERROR':
        return 'Connection Error';
      case 'PERMISSION_ERROR':
        return 'Permission Required';
      case 'LOCATION_ERROR':
        return 'Location Error';
      case 'AUTH_ERROR':
        return 'Authentication Error';
      case 'DATABASE_ERROR':
        return 'Database Error';
      case 'TIMEOUT_ERROR':
        return 'Request Timeout';
      default:
        return 'Error';
    }
  }

  showNetworkError(onRetry?: () => void) {
    this.showError(
      'Network connection failed. Please check your internet connection and try again.',
      'NETWORK_ERROR',
      [
        { title: 'Cancel', style: 'cancel' },
        ...(onRetry ? [{ title: 'Retry', onPress: onRetry }] : [])
      ]
    );
  }

  showLocationError(onRetry?: () => void) {
    this.showError(
      'Location access is required for this feature. Please enable location permissions in your device settings.',
      'LOCATION_ERROR',
      [
        { title: 'Cancel', style: 'cancel' },
        ...(onRetry ? [{ title: 'Retry', onPress: onRetry }] : [])
      ]
    );
  }

  showPermissionError(permission: string, onRetry?: () => void) {
    this.showError(
      `${permission} permission is required. Please enable it in your device settings.`,
      'PERMISSION_ERROR',
      [
        { title: 'Cancel', style: 'cancel' },
        ...(onRetry ? [{ title: 'Retry', onPress: onRetry }] : [])
      ]
    );
  }

  showAuthError(onRetry?: () => void) {
    this.showError(
      'Authentication failed. Please sign in again.',
      'AUTH_ERROR',
      [
        { title: 'Cancel', style: 'cancel' },
        ...(onRetry ? [{ title: 'Retry', onPress: onRetry }] : [])
      ]
    );
  }

  showDatabaseError(operation: string, onRetry?: () => void) {
    this.showError(
      `Failed to ${operation}. Please try again.`,
      'DATABASE_ERROR',
      [
        { title: 'Cancel', style: 'cancel' },
        ...(onRetry ? [{ title: 'Retry', onPress: onRetry }] : [])
      ]
    );
  }

  showTimeoutError(operation: string, onRetry?: () => void) {
    this.showError(
      `${operation} timed out. Please try again.`,
      'TIMEOUT_ERROR',
      [
        { title: 'Cancel', style: 'cancel' },
        ...(onRetry ? [{ title: 'Retry', onPress: onRetry }] : [])
      ]
    );
  }

  // Get error statistics
  getErrorStats() {
    const stats = {
      total: this.errorLog.length,
      byCode: {} as { [key: string]: number },
      byContext: {} as { [key: string]: number },
      recent: this.errorLog.slice(0, 10),
    };

    this.errorLog.forEach(error => {
      stats.byCode[error.code] = (stats.byCode[error.code] || 0) + 1;
      if (error.context) {
        stats.byContext[error.context] = (stats.byContext[error.context] || 0) + 1;
      }
    });

    return stats;
  }

  // Clear error log
  clearErrorLog() {
    this.errorLog = [];
  }

  // Get recent errors
  getRecentErrors(count: number = 10) {
    return this.errorLog.slice(0, count);
  }

  // Check if error is retryable
  isRetryableError(error: Error | string): boolean {
    const code = this.getErrorCode(error);
    return ['NETWORK_ERROR', 'TIMEOUT_ERROR', 'DATABASE_ERROR'].includes(code);
  }

  // Get user-friendly error message
  getUserFriendlyMessage(error: Error | string): string {
    const code = this.getErrorCode(error);
    
    switch (code) {
      case 'NETWORK_ERROR':
        return 'Please check your internet connection and try again.';
      case 'PERMISSION_ERROR':
        return 'Please enable the required permissions in your device settings.';
      case 'LOCATION_ERROR':
        return 'Please enable location access for this app.';
      case 'AUTH_ERROR':
        return 'Please sign in again to continue.';
      case 'DATABASE_ERROR':
        return 'Something went wrong. Please try again.';
      case 'TIMEOUT_ERROR':
        return 'The request took too long. Please try again.';
      default:
        return 'Something went wrong. Please try again.';
    }
  }
}

export const errorService = new ErrorService();
