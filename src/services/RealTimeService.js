import { supabase } from '../config/supabase';
import { EventEmitter } from 'events';

class RealTimeService extends EventEmitter {
  constructor() {
    super();
    this.subscriptions = new Map();
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  // Initialize real-time subscriptions
  async initialize() {
    try {
      console.log('🔄 Initializing real-time subscriptions...');
      
      // Subscribe to hymns changes
      await this.subscribeToHymns();
      
      // Subscribe to featured hymns changes
      await this.subscribeToFeaturedHymns();
      
      // Subscribe to hymn schedule changes
      await this.subscribeToHymnSchedule();
      
      // Subscribe to announcements
      await this.subscribeToAnnouncements();
      
      this.isConnected = true;
      console.log('✅ Real-time subscriptions initialized');
      
    } catch (error) {
      console.error('❌ Error initializing real-time subscriptions:', error);
      this.handleReconnect();
    }
  }

  // Subscribe to hymns table changes
  async subscribeToHymns() {
    const subscription = supabase
      .channel('hymns_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'hymns'
        },
        (payload) => {
          console.log('🎵 Hymn changed:', payload);
          this.handleHymnChange(payload);
        }
      )
      .subscribe();

    this.subscriptions.set('hymns', subscription);
  }

  // Subscribe to featured hymns changes
  async subscribeToFeaturedHymns() {
    const subscription = supabase
      .channel('featured_hymns_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'hymns',
          filter: 'featured=eq.true'
        },
        (payload) => {
          console.log('⭐ Featured hymn changed:', payload);
          this.handleFeaturedHymnChange(payload);
        }
      )
      .subscribe();

    this.subscriptions.set('featured_hymns', subscription);
  }

  // Subscribe to hymn schedule changes
  async subscribeToHymnSchedule() {
    const subscription = supabase
      .channel('hymn_schedule_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'hymn_schedule'
        },
        (payload) => {
          console.log('📅 Hymn schedule changed:', payload);
          this.handleHymnScheduleChange(payload);
        }
      )
      .subscribe();

    this.subscriptions.set('hymn_schedule', subscription);
  }

  // Subscribe to announcements
  async subscribeToAnnouncements() {
    const subscription = supabase
      .channel('announcements_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notification_campaigns',
          filter: 'type=eq.announcement'
        },
        (payload) => {
          console.log('📢 Announcement changed:', payload);
          this.handleAnnouncementChange(payload);
        }
      )
      .subscribe();

    this.subscriptions.set('announcements', subscription);
  }

  // Handle hymn changes
  handleHymnChange(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    // Emit custom event for components to listen to (React Native compatible)
    const event = {
      type: 'hymnChanged',
      detail: {
        eventType,
        newRecord,
        oldRecord,
        timestamp: new Date().toISOString()
      }
    };
    
    // Use EventEmitter or custom event system for React Native
    this.emit('hymnChanged', event.detail);
  }

  // Handle featured hymn changes
  handleFeaturedHymnChange(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    const event = {
      type: 'featuredHymnChanged',
      detail: {
        eventType,
        newRecord,
        oldRecord,
        timestamp: new Date().toISOString()
      }
    };
    
    this.emit('featuredHymnChanged', event.detail);
  }

  // Handle hymn schedule changes
  handleHymnScheduleChange(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    const event = {
      type: 'hymnScheduleChanged',
      detail: {
        eventType,
        newRecord,
        oldRecord,
        timestamp: new Date().toISOString()
      }
    };
    
    this.emit('hymnScheduleChanged', event.detail);
  }

  // Handle announcement changes
  handleAnnouncementChange(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    const event = {
      type: 'announcementChanged',
      detail: {
        eventType,
        newRecord,
        oldRecord,
        timestamp: new Date().toISOString()
      }
    };
    
    this.emit('announcementChanged', event.detail);
  }

  // Handle reconnection
  handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    console.log(`🔄 Attempting reconnection ${this.reconnectAttempts}/${this.maxReconnectAttempts}...`);

    setTimeout(() => {
      this.initialize();
    }, 5000 * this.reconnectAttempts); // Exponential backoff
  }

  // Get connection status
  isConnectedToRealTime() {
    return this.isConnected;
  }

  // Get subscription status
  getSubscriptionStatus() {
    const status = {};
    for (const [name, subscription] of this.subscriptions) {
      status[name] = subscription.state;
    }
    return status;
  }

  // Unsubscribe from specific channel
  unsubscribe(channelName) {
    const subscription = this.subscriptions.get(channelName);
    if (subscription) {
      supabase.removeChannel(subscription);
      this.subscriptions.delete(channelName);
      console.log(`✅ Unsubscribed from ${channelName}`);
    }
  }

  // Unsubscribe from all channels
  unsubscribeAll() {
    for (const [name, subscription] of this.subscriptions) {
      supabase.removeChannel(subscription);
    }
    this.subscriptions.clear();
    this.isConnected = false;
    console.log('✅ Unsubscribed from all channels');
  }

  // Cleanup
  cleanup() {
    this.unsubscribeAll();
  }
}

// Export singleton instance
export default new RealTimeService();
