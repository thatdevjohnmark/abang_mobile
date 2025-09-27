import { useCallback } from 'react';
import { ErrorAction, errorService } from '../services/errorService';

export interface UseErrorHandlerOptions {
  context?: string;
  onError?: (error: Error | string) => void;
  showAlert?: boolean;
}

export interface UseErrorHandlerReturn {
  handleError: (error: Error | string, actions?: ErrorAction[], details?: any) => void;
  handleNetworkError: (onRetry?: () => void) => void;
  handleLocationError: (onRetry?: () => void) => void;
  handlePermissionError: (permission: string, onRetry?: () => void) => void;
  handleAuthError: (onRetry?: () => void) => void;
  handleDatabaseError: (operation: string, onRetry?: () => void) => void;
  handleTimeoutError: (operation: string, onRetry?: () => void) => void;
  isRetryableError: (error: Error | string) => boolean;
  getUserFriendlyMessage: (error: Error | string) => string;
  getErrorStats: () => any;
  getRecentErrors: (count?: number) => any[];
  clearErrorLog: () => void;
}

export function useErrorHandler(options: UseErrorHandlerOptions = {}): UseErrorHandlerReturn {
  const { context, onError, showAlert = true } = options;

  const handleError = useCallback((
    error: Error | string,
    actions?: ErrorAction[],
    details?: any
  ) => {
    // Log the error
    errorService.logError(error, context, details);

    // Call custom error handler
    onError?.(error);

    // Show alert if enabled
    if (showAlert) {
      errorService.showError(error, context, actions, details);
    }
  }, [context, onError, showAlert]);

  const handleNetworkError = useCallback((onRetry?: () => void) => {
    errorService.showNetworkError(onRetry);
  }, []);

  const handleLocationError = useCallback((onRetry?: () => void) => {
    errorService.showLocationError(onRetry);
  }, []);

  const handlePermissionError = useCallback((permission: string, onRetry?: () => void) => {
    errorService.showPermissionError(permission, onRetry);
  }, []);

  const handleAuthError = useCallback((onRetry?: () => void) => {
    errorService.showAuthError(onRetry);
  }, []);

  const handleDatabaseError = useCallback((operation: string, onRetry?: () => void) => {
    errorService.showDatabaseError(operation, onRetry);
  }, []);

  const handleTimeoutError = useCallback((operation: string, onRetry?: () => void) => {
    errorService.showTimeoutError(operation, onRetry);
  }, []);

  const isRetryableError = useCallback((error: Error | string) => {
    return errorService.isRetryableError(error);
  }, []);

  const getUserFriendlyMessage = useCallback((error: Error | string) => {
    return errorService.getUserFriendlyMessage(error);
  }, []);

  const getErrorStats = useCallback(() => {
    return errorService.getErrorStats();
  }, []);

  const getRecentErrors = useCallback((count: number = 10) => {
    return errorService.getRecentErrors(count);
  }, []);

  const clearErrorLog = useCallback(() => {
    errorService.clearErrorLog();
  }, []);

  return {
    handleError,
    handleNetworkError,
    handleLocationError,
    handlePermissionError,
    handleAuthError,
    handleDatabaseError,
    handleTimeoutError,
    isRetryableError,
    getUserFriendlyMessage,
    getErrorStats,
    getRecentErrors,
    clearErrorLog,
  };
}
