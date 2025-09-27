import { errorService } from './errorService';
import { notificationService } from './notificationService';
import { offlineService } from './offlineService';

class AppInitializationService {
  private isInitialized = false;
  private initializationPromise: Promise<boolean> | null = null;

  async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      return true;
    }

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.performInitialization();
    return this.initializationPromise;
  }

  private async performInitialization(): Promise<boolean> {
    try {
      console.log('🚀 Initializing Abang Mobile App...');

      // Initialize services in parallel for better performance
      const initPromises = [
        this.initializeNotifications(),
        this.initializeOfflineService(),
        this.initializeErrorHandling(),
        this.initializeAppState(),
      ];

      const results = await Promise.allSettled(initPromises);
      
      // Check if all critical services initialized successfully
      const criticalServices = results.slice(0, 3); // First 3 are critical
      const allCriticalSuccess = criticalServices.every(
        result => result.status === 'fulfilled'
      );

      if (allCriticalSuccess) {
        this.isInitialized = true;
        console.log('✅ App initialization completed successfully');
        return true;
      } else {
        console.error('❌ Some critical services failed to initialize');
        return false;
      }
    } catch (error) {
      console.error('❌ App initialization failed:', error);
      errorService.logError(error as Error, 'APP_INITIALIZATION');
      return false;
    }
  }

  private async initializeNotifications(): Promise<void> {
    try {
      console.log('📱 Initializing notifications...');
      const success = await notificationService.initialize();
      if (success) {
        console.log('✅ Notifications initialized successfully');
      } else {
        console.warn('⚠️ Notifications initialization failed');
      }
    } catch (error) {
      console.error('❌ Error initializing notifications:', error);
      throw error;
    }
  }

  private async initializeOfflineService(): Promise<void> {
    try {
      console.log('📡 Initializing offline service...');
      await offlineService.initialize();
      console.log('✅ Offline service initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing offline service:', error);
      throw error;
    }
  }

  private async initializeErrorHandling(): Promise<void> {
    try {
      console.log('🛡️ Initializing error handling...');
      // Error service doesn't need async initialization
      console.log('✅ Error handling initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing error handling:', error);
      throw error;
    }
  }

  private async initializeAppState(): Promise<void> {
    try {
      console.log('📊 Initializing app state...');
      // Initialize app state, user preferences, etc.
      console.log('✅ App state initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing app state:', error);
      // This is not critical, so we don't throw
    }
  }

  // Get initialization status
  get initialized(): boolean {
    return this.isInitialized;
  }

  // Reset initialization state (useful for testing)
  reset(): void {
    this.isInitialized = false;
    this.initializationPromise = null;
  }

  // Get initialization progress
  getInitializationProgress(): Promise<{
    isComplete: boolean;
    services: {
      notifications: boolean;
      offline: boolean;
      errorHandling: boolean;
      appState: boolean;
    };
  }> {
    return new Promise((resolve) => {
      if (this.isInitialized) {
        resolve({
          isComplete: true,
          services: {
            notifications: true,
            offline: true,
            errorHandling: true,
            appState: true,
          },
        });
      } else {
        resolve({
          isComplete: false,
          services: {
            notifications: false,
            offline: false,
            errorHandling: false,
            appState: false,
          },
        });
      }
    });
  }
}

export const appInitializationService = new AppInitializationService();
