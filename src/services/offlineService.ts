import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from '../api/supabase';

interface OfflineAction {
  id: string;
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  data: any;
  timestamp: number;
  retryCount: number;
}

class OfflineService {
  private isOnline: boolean = true;
  private pendingActions: OfflineAction[] = [];
  private syncInProgress: boolean = false;
  private listeners: Array<(isOnline: boolean) => void> = [];

  async initialize() {
    // Set up network state listener
    NetInfo.addEventListener(state => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? false;
      
      if (wasOnline !== this.isOnline) {
        this.notifyListeners();
        
        if (this.isOnline && this.pendingActions.length > 0) {
          this.syncPendingActions();
        }
      }
    });

    // Load pending actions from storage
    await this.loadPendingActions();
    
    // Initial sync if online
    if (this.isOnline) {
      this.syncPendingActions();
    }
  }

  addListener(callback: (isOnline: boolean) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.isOnline));
  }

  async queueAction(type: 'INSERT' | 'UPDATE' | 'DELETE', table: string, data: any) {
    const action: OfflineAction = {
      id: `${Date.now()}-${Math.random()}`,
      type,
      table,
      data,
      timestamp: Date.now(),
      retryCount: 0,
    };

    this.pendingActions.push(action);
    await this.savePendingActions();

    // Try to sync immediately if online
    if (this.isOnline && !this.syncInProgress) {
      this.syncPendingActions();
    }

    return action.id;
  }

  private async loadPendingActions() {
    try {
      const stored = await AsyncStorage.getItem('offline_actions');
      if (stored) {
        this.pendingActions = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Error loading pending actions:', error);
    }
  }

  private async savePendingActions() {
    try {
      await AsyncStorage.setItem('offline_actions', JSON.stringify(this.pendingActions));
    } catch (error) {
      console.error('Error saving pending actions:', error);
    }
  }

  private async syncPendingActions() {
    if (this.syncInProgress || this.pendingActions.length === 0) {
      return;
    }

    this.syncInProgress = true;
    console.log(`🔄 Syncing ${this.pendingActions.length} pending actions...`);

    const actionsToSync = [...this.pendingActions];
    const successfulActions: string[] = [];
    const failedActions: OfflineAction[] = [];

    for (const action of actionsToSync) {
      try {
        await this.executeAction(action);
        successfulActions.push(action.id);
      } catch (error) {
        console.error(`Error syncing action ${action.id}:`, error);
        
        // Increment retry count
        action.retryCount++;
        
        // Remove action if it has failed too many times
        if (action.retryCount >= 3) {
          console.log(`Removing action ${action.id} after ${action.retryCount} failures`);
        } else {
          failedActions.push(action);
        }
      }
    }

    // Update pending actions
    this.pendingActions = failedActions;
    await this.savePendingActions();

    this.syncInProgress = false;
    
    if (successfulActions.length > 0) {
      console.log(`✅ Successfully synced ${successfulActions.length} actions`);
    }
    
    if (failedActions.length > 0) {
      console.log(`❌ ${failedActions.length} actions failed and will be retried`);
    }
  }

  private async executeAction(action: OfflineAction) {
    const { type, table, data } = action;

    switch (type) {
      case 'INSERT':
        const { error: insertError } = await supabase
          .from(table)
          .insert(data);
        if (insertError) throw insertError;
        break;

      case 'UPDATE':
        const { error: updateError } = await supabase
          .from(table)
          .update(data)
          .eq('id', data.id);
        if (updateError) throw updateError;
        break;

      case 'DELETE':
        const { error: deleteError } = await supabase
          .from(table)
          .delete()
          .eq('id', data.id);
        if (deleteError) throw deleteError;
        break;
    }
  }

  // Convenience methods for common operations
  async queueLocationUpdate(locationData: any) {
    return this.queueAction('INSERT', 'locations', locationData);
  }

  async queueTripUpdate(tripData: any) {
    return this.queueAction('UPDATE', 'trips', tripData);
  }

  async queuePassengerTripUpdate(passengerTripData: any) {
    return this.queueAction('UPDATE', 'passenger_trips', passengerTripData);
  }


  // Get offline status
  get isOffline() {
    return !this.isOnline;
  }

  get pendingActionsCount() {
    return this.pendingActions.length;
  }

  get isSyncing() {
    return this.syncInProgress;
  }

  // Clear all pending actions (use with caution)
  async clearPendingActions() {
    this.pendingActions = [];
    await this.savePendingActions();
  }

  // Get pending actions for debugging
  getPendingActions() {
    return [...this.pendingActions];
  }
}

export const offlineService = new OfflineService();
