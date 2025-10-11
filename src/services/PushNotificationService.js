import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from '../config/supabase';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class PushNotificationService {
  constructor() {
    this.expoPushToken = null;
    this.notificationListener = null;
    this.responseListener = null;
  }

  // Register for push notifications
  async registerForPushNotificationsAsync() {
    try {
      if (!Device.isDevice) {
        console.log('⚠️ Must use physical device for Push Notifications');
        return null;
      }

      // Check if running in Expo Go (push notifications not supported)
      try {
        // This will throw an error in Expo Go
        await Notifications.getPermissionsAsync();
      } catch (error) {
        if (error.message.includes('expo-notifications')) {
          console.log('⚠️ Push notifications not supported in Expo Go. Use development build for full functionality.');
          return null;
        }
        throw error; // Re-throw if it's a different error
      }

      // Check existing permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // Request permissions if not granted
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('❌ Failed to get push token for push notification!');
        return null;
      }

      // Get the token (use default project ID for development)
      const token = await Notifications.getExpoPushTokenAsync({
        // Remove projectId to use default, or add your actual project ID
      });

      console.log('✅ Push notification token:', token.data);

      // Configure for Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      this.expoPushToken = token.data;
      await this.saveTokenToSupabase(token.data);
      
      return token.data;
    } catch (error) {
      console.error('❌ Error registering for push notifications:', error);
      return null;
    }
  }

  // Save token to Supabase
  async saveTokenToSupabase(token) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('⚠️ No user logged in, skipping token save');
        return;
      }

      const { error } = await supabase
        .from('user_notification_tokens')
        .upsert({
          user_id: user.id,
          token: token,
          device_type: Platform.OS || 'unknown',
          is_active: true,
          last_used: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id,token'
        });

      if (error) {
        console.error('❌ Error saving push token:', error);
      } else {
        console.log('✅ Push token saved to Supabase');
      }
    } catch (error) {
      console.error('❌ Error in saveTokenToSupabase:', error);
    }
  }

  // Setup notification listeners
  setupNotificationListeners() {
    // Handle notifications received while app is running
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('📱 Notification received:', notification);
      // Handle notification data
      this.handleNotificationReceived(notification);
    });

    // Handle notification taps
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('👆 Notification tapped:', response);
      this.handleNotificationTap(response);
    });
  }

  // Handle notification received
  handleNotificationReceived(notification) {
    // You can show in-app notifications, update UI, etc.
    console.log('🔔 In-app notification:', notification.request.content);
  }

  // Handle notification tap
  handleNotificationTap(response) {
    const data = response.notification.request.content.data;
    
    if (data?.hymn_id) {
      // Navigate to specific hymn
      console.log('🎵 Opening hymn:', data.hymn_id);
      // This will be handled by the navigation system
    } else if (data?.type === 'announcement') {
      // Handle announcement
      console.log('📢 Opening announcement:', data.announcement_id);
    }
  }

  // Send test notification (for testing)
  async sendTestNotification() {
    if (!this.expoPushToken) {
      console.log('❌ No push token available');
      return;
    }

    const message = {
      to: this.expoPushToken,
      sound: 'default',
      title: 'CFL Hymnal Test',
      body: 'This is a test notification from CFL Hymnal!',
      data: { type: 'test' },
    };

    try {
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
      console.log('📤 Test notification sent:', result);
      return result;
    } catch (error) {
      console.error('❌ Error sending test notification:', error);
    }
  }

  // Cleanup listeners
  cleanup() {
    try {
      if (this.notificationListener && typeof this.notificationListener.remove === 'function') {
        this.notificationListener.remove();
      }
      if (this.responseListener && typeof this.responseListener.remove === 'function') {
        this.responseListener.remove();
      }
      console.log('✅ Notification listeners cleaned up');
    } catch (error) {
      console.warn('⚠️ Error cleaning up notification listeners:', error);
    }
  }
}

// Export singleton instance
export default new PushNotificationService();
