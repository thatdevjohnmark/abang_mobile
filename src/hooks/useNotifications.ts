import { useEffect, useState } from 'react';
import { NotificationData, notificationService } from '../services/notificationService';

export interface UseNotificationsOptions {
  enabled?: boolean;
  onNotificationReceived?: (notification: any) => void;
  onNotificationResponse?: (response: any) => void;
}

export interface UseNotificationsReturn {
  isInitialized: boolean;
  hasPermission: boolean;
  sendNotification: (notification: NotificationData) => Promise<void>;
  sendToRole: (role: string, notification: NotificationData) => Promise<void>;
  sendTripUpdate: (tripId: string, message: string) => Promise<void>;
  sendPassengerRequest: (passengerName: string, location: string) => Promise<void>;
  sendLocationAlert: (message: string) => Promise<void>;
  sendSystemAlert: (message: string) => Promise<void>;
}

export function useNotifications(options: UseNotificationsOptions = {}): UseNotificationsReturn {
  const { enabled = true, onNotificationReceived, onNotificationResponse } = options;
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const initializeNotifications = async () => {
      try {
        const success = await notificationService.initialize();
        setIsInitialized(success);
        setHasPermission(success);
      } catch (error) {
        console.error('Error initializing notifications:', error);
        setIsInitialized(false);
        setHasPermission(false);
      }
    };

    initializeNotifications();

    return () => {
      notificationService.cleanup();
    };
  }, [enabled]);

  const sendNotification = async (notification: NotificationData) => {
    if (!isInitialized) return;
    await notificationService.sendLocalNotification(notification);
  };

  const sendToRole = async (role: string, notification: NotificationData) => {
    if (!isInitialized) return;
    await notificationService.sendNotificationToRole(role, notification);
  };

  const sendTripUpdate = async (tripId: string, message: string) => {
    if (!isInitialized) return;
    await notificationService.notifyTripUpdate(tripId, message);
  };

  const sendPassengerRequest = async (passengerName: string, location: string) => {
    if (!isInitialized) return;
    await notificationService.notifyPassengerRequest(passengerName, location);
  };

  const sendLocationAlert = async (message: string) => {
    if (!isInitialized) return;
    await notificationService.notifyLocationAlert(message);
  };

  const sendSystemAlert = async (message: string) => {
    if (!isInitialized) return;
    await notificationService.notifySystemAlert(message);
  };

  return {
    isInitialized,
    hasPermission,
    sendNotification,
    sendToRole,
    sendTripUpdate,
    sendPassengerRequest,
    sendLocationAlert,
    sendSystemAlert,
  };
}
