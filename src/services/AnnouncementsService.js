import { supabase } from '../config/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

class AnnouncementsService {
  constructor() {
    this.announcements = [];
    this.readAnnouncements = new Set();
    this.STORAGE_KEY = 'read_announcements';
  }

  // Load announcements from Supabase
  async loadAnnouncements() {
    try {
      console.log('📢 Loading announcements from Supabase...');

      // Load read announcements from storage
      await this.loadReadAnnouncements();

      const { data, error } = await supabase
        .from('notification_campaigns')
        .select('*')
        .eq('is_active', true)
        .eq('type', 'announcement')
        .gte('scheduled_at', new Date().toISOString())
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      this.announcements = data || [];
      
      // Filter out read announcements
      const unreadAnnouncements = this.announcements.filter(
        announcement => !this.readAnnouncements.has(announcement.id.toString())
      );

      console.log('✅ Announcements loaded:', {
        total: this.announcements.length,
        unread: unreadAnnouncements.length
      });

      return unreadAnnouncements;
    } catch (error) {
      console.error('❌ Error loading announcements:', error);
      return [];
    }
  }

  // Load read announcements from storage
  async loadReadAnnouncements() {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const readIds = JSON.parse(stored);
        this.readAnnouncements = new Set(readIds);
      }
    } catch (error) {
      console.error('❌ Error loading read announcements:', error);
    }
  }

  // Save read announcements to storage
  async saveReadAnnouncements() {
    try {
      const readIds = Array.from(this.readAnnouncements);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(readIds));
    } catch (error) {
      console.error('❌ Error saving read announcements:', error);
    }
  }

  // Mark announcement as read
  async markAsRead(announcementId) {
    try {
      this.readAnnouncements.add(announcementId.toString());
      await this.saveReadAnnouncements();
      
      console.log('✅ Announcement marked as read:', announcementId);
    } catch (error) {
      console.error('❌ Error marking announcement as read:', error);
    }
  }

  // Get unread announcements
  getUnreadAnnouncements() {
    return this.announcements.filter(
      announcement => !this.readAnnouncements.has(announcement.id.toString())
    );
  }

  // Get announcement by ID
  getAnnouncementById(id) {
    return this.announcements.find(announcement => announcement.id === id);
  }

  // Check if announcement is read
  isAnnouncementRead(announcementId) {
    return this.readAnnouncements.has(announcementId.toString());
  }

  // Get priority announcements (high priority, unread)
  getPriorityAnnouncements() {
    return this.getUnreadAnnouncements().filter(
      announcement => announcement.priority === 'high'
    );
  }

  // Format announcement for display
  formatAnnouncement(announcement) {
    return {
      id: announcement.id,
      title: announcement.title,
      message: announcement.message,
      type: announcement.type || 'info',
      priority: announcement.priority || 'normal',
      action_url: announcement.action_url,
      action_text: announcement.action_text,
      scheduled_at: announcement.scheduled_at,
      created_at: announcement.created_at,
      isRead: this.isAnnouncementRead(announcement.id)
    };
  }

  // Clear all read announcements (for testing)
  async clearReadAnnouncements() {
    try {
      this.readAnnouncements.clear();
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      console.log('✅ Read announcements cleared');
    } catch (error) {
      console.error('❌ Error clearing read announcements:', error);
    }
  }

  // Refresh announcements
  async refresh() {
    return await this.loadAnnouncements();
  }
}

// Export singleton instance
export default new AnnouncementsService();

