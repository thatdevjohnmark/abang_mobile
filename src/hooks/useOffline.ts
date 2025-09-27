import { useEffect, useState } from 'react';
import { offlineService } from '../services/offlineService';

export interface UseOfflineOptions {
  onConnectionChange?: (isOnline: boolean) => void;
  onSyncComplete?: (syncedCount: number) => void;
}

export interface UseOfflineReturn {
  isOnline: boolean;
  isOffline: boolean;
  pendingActionsCount: number;
  isSyncing: boolean;
  queueAction: (type: 'INSERT' | 'UPDATE' | 'DELETE', table: string, data: any) => Promise<string>;
  queueLocationUpdate: (locationData: any) => Promise<string>;
  queueTripUpdate: (tripData: any) => Promise<string>;
  queuePassengerTripUpdate: (passengerTripData: any) => Promise<string>;
  clearPendingActions: () => Promise<void>;
  getPendingActions: () => any[];
}

export function useOffline(options: UseOfflineOptions = {}): UseOfflineReturn {
  const { onConnectionChange, onSyncComplete } = options;
  const [isOnline, setIsOnline] = useState(offlineService.isOnline);
  const [pendingActionsCount, setPendingActionsCount] = useState(offlineService.pendingActionsCount);
  const [isSyncing, setIsSyncing] = useState(offlineService.isSyncing);

  useEffect(() => {
    // Initialize offline service
    offlineService.initialize();

    // Set up listener for connection changes
    const unsubscribe = offlineService.addListener((online) => {
      setIsOnline(online);
      setPendingActionsCount(offlineService.pendingActionsCount);
      setIsSyncing(offlineService.isSyncing);
      onConnectionChange?.(online);
    });

    // Set up periodic updates for pending actions count
    const interval = setInterval(() => {
      setPendingActionsCount(offlineService.pendingActionsCount);
      setIsSyncing(offlineService.isSyncing);
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [onConnectionChange]);

  const queueAction = async (type: 'INSERT' | 'UPDATE' | 'DELETE', table: string, data: any) => {
    const actionId = await offlineService.queueAction(type, table, data);
    setPendingActionsCount(offlineService.pendingActionsCount);
    return actionId;
  };

  const queueLocationUpdate = async (locationData: any) => {
    const actionId = await offlineService.queueLocationUpdate(locationData);
    setPendingActionsCount(offlineService.pendingActionsCount);
    return actionId;
  };

  const queueTripUpdate = async (tripData: any) => {
    const actionId = await offlineService.queueTripUpdate(tripData);
    setPendingActionsCount(offlineService.pendingActionsCount);
    return actionId;
  };

  const queuePassengerTripUpdate = async (passengerTripData: any) => {
    const actionId = await offlineService.queuePassengerTripUpdate(passengerTripData);
    setPendingActionsCount(offlineService.pendingActionsCount);
    return actionId;
  };


  const clearPendingActions = async () => {
    await offlineService.clearPendingActions();
    setPendingActionsCount(0);
  };

  const getPendingActions = () => {
    return offlineService.getPendingActions();
  };

  return {
    isOnline,
    isOffline: !isOnline,
    pendingActionsCount,
    isSyncing,
    queueAction,
    queueLocationUpdate,
    queueTripUpdate,
    queuePassengerTripUpdate,
    clearPendingActions,
    getPendingActions,
  };
}
