import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from '../api/supabase';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface NotificationData {
  title: string;
  body: string;
  data?: any;
  type: 'trip_update' | 'location_alert' | 'passenger_request' | 'system_alert';
}

class NotificationService {
  private expoPushToken: string | null = null;
  private notificationListener: any = null;
  private responseListener: any = null;

  async initialize() {
    try {
      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        return false;
      }

      // Get push token
      if (Device.isDevice) {
        const token = await Notifications.getExpoPushTokenAsync({
          projectId: 'your-expo-project-id', // Replace with your actual project ID
        });
        this.expoPushToken = token.data;
        console.log('Expo push token:', this.expoPushToken);

        // Save token to user profile
        await this.savePushToken();
      } else {
        console.log('Must use physical device for Push Notifications');
        return false;
      }

      // Configure notification channel for Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      // Set up notification listeners
      this.setupNotificationListeners();

      return true;
    } catch (error) {
      console.error('Error initializing notifications:', error);
      return false;
    }
  }

  private async savePushToken() {
    if (!this.expoPushToken) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('users')
        .update({ 
          push_token: this.expoPushToken,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) {
        console.error('Error saving push token:', error);
      } else {
        console.log('Push token saved successfully');
      }
    } catch (error) {
      console.error('Error saving push token:', error);
    }
  }

  private setupNotificationListeners() {
    // Handle notifications received while app is foregrounded
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
      // Handle the notification data here
      this.handleNotificationReceived(notification);
    });

    // Handle user interactions with notifications
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
      // Handle notification tap/action here
      this.handleNotificationResponse(response);
    });
  }

  private handleNotificationReceived(notification: Notifications.Notification) {
    const { data } = notification.request.content;
    
    switch (data?.type) {
      case 'trip_update':
        // Handle trip update notification
        break;
      case 'location_alert':
        // Handle location alert
        break;
      case 'passenger_request':
        // Handle passenger request
        break;
      case 'system_alert':
        // Handle system alert
        break;
    }
  }

  private handleNotificationResponse(response: Notifications.NotificationResponse) {
    const { data } = response.notification.request.content;
    
    // Navigate based on notification type
    switch (data?.type) {
      case 'trip_update':
        // Navigate to trip details
        break;
      case 'passenger_request':
        // Navigate to passenger management
        break;
    }
  }

  async sendLocalNotification(notification: NotificationData) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: notification.data,
        },
        trigger: null, // Show immediately
      });
    } catch (error) {
      console.error('Error sending local notification:', error);
    }
  }

  async sendPushNotification(userId: string, notification: NotificationData) {
    try {
      // Get user's push token
      const { data: user, error } = await supabase
        .from('users')
        .select('push_token')
        .eq('id', userId)
        .single();

      if (error || !user?.push_token) {
        console.log('No push token found for user:', userId);
        return;
      }

      // Send push notification via Expo
      const message = {
        to: user.push_token,
        sound: 'default',
        title: notification.title,
        body: notification.body,
        data: notification.data,
      };

      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
      });

      const result = await response.json();
      console.log('Push notification sent:', result);
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  }

  async sendNotificationToRole(role: string, notification: NotificationData) {
    try {
      const { data: users, error } = await supabase
        .from('users')
        .select('id, push_token')
        .eq('role', role)
        .not('push_token', 'is', null);

      if (error) {
        console.error('Error fetching users for role:', error);
        return;
      }

      // Send to all users with the specified role
      for (const user of users || []) {
        await this.sendPushNotification(user.id, notification);
      }
    } catch (error) {
      console.error('Error sending notification to role:', error);
    }
  }

  cleanup() {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
    }
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
    }
  }

  // Convenience methods for common notifications
  async notifyTripUpdate(tripId: string, message: string) {
    await this.sendLocalNotification({
      title: 'Trip Update',
      body: message,
      data: { tripId, type: 'trip_update' },
      type: 'trip_update',
    });
  }

  async notifyPassengerRequest(passengerName: string, location: string) {
    await this.sendLocalNotification({
      title: 'Passenger Request',
      body: `${passengerName} wants to board at ${location}`,
      data: { type: 'passenger_request' },
      type: 'passenger_request',
    });
  }

  async notifyLocationAlert(message: string) {
    await this.sendLocalNotification({
      title: 'Location Alert',
      body: message,
      data: { type: 'location_alert' },
      type: 'location_alert',
    });
  }

  async notifySystemAlert(message: string) {
    await this.sendLocalNotification({
      title: 'System Alert',
      body: message,
      data: { type: 'system_alert' },
      type: 'system_alert',
    });
  }
}

export const notificationService = new NotificationService();
