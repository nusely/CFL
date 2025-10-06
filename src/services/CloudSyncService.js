import AsyncStorage from '@react-native-async-storage/async-storage';
import OfflineStorageService from './OfflineStorageService';
import NetworkService from './NetworkService';
import SupabaseService from './SupabaseService';

class CloudSyncService {
  constructor() {
    // Placeholder endpoints - replace with your actual backend URLs when ready
    this.syncEndpoints = {
      favorites: 'https://api.cflhymns.com/sync/favorites', // Placeholder
      settings: 'https://api.cflhymns.com/sync/settings',   // Placeholder
      preferences: 'https://api.cflhymns.com/sync/preferences', // Placeholder
      // Add more endpoints as needed when you set up your backend
    };
    
    this.syncQueue = [];
    this.isSyncing = false;
    this.syncInterval = null;
    this.lastSyncTime = null;
  }

  // Initialize cloud sync
  async initialize() {
    try {
      console.log('☁️ Initializing cloud sync...');
      
      // Load sync configuration
      await this.loadSyncConfig();
      
      // Start periodic sync if online
      if (NetworkService.isConnected()) {
        this.startPeriodicSync();
      }
      
      // Listen for network changes
      NetworkService.addListener(this.handleNetworkChange.bind(this));
      
      console.log('✅ Cloud sync initialized');
    } catch (error) {
      console.error('❌ Error initializing cloud sync:', error);
    }
  }

  async loadSyncConfig() {
    try {
      const config = await AsyncStorage.getItem('sync_config');
      if (config) {
        const parsedConfig = JSON.parse(config);
        this.syncInterval = parsedConfig.syncInterval || 300000; // 5 minutes default
        this.lastSyncTime = parsedConfig.lastSyncTime ? new Date(parsedConfig.lastSyncTime) : null;
      } else {
        // Default configuration
        const defaultConfig = {
          syncInterval: 300000, // 5 minutes
          autoSync: true,
          syncOnWifiOnly: false,
          maxRetries: 3,
        };
        await AsyncStorage.setItem('sync_config', JSON.stringify(defaultConfig));
        this.syncInterval = defaultConfig.syncInterval;
      }
    } catch (error) {
      console.error('Error loading sync config:', error);
    }
  }

  handleNetworkChange({ isOnline }) {
    if (isOnline) {
      this.startPeriodicSync();
      this.performFullSync(); // Sync when coming back online
    } else {
      this.stopPeriodicSync();
    }
  }

  startPeriodicSync() {
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
    }
    
    this.syncIntervalId = setInterval(() => {
      if (NetworkService.isConnected() && !this.isSyncing) {
        this.performFullSync();
      }
    }, this.syncInterval);
  }

  stopPeriodicSync() {
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
      this.syncIntervalId = null;
    }
  }

  // Perform full synchronization
  async performFullSync() {
    if (this.isSyncing || !NetworkService.isConnected()) {
      return;
    }

    this.isSyncing = true;
    console.log('🔄 Starting full sync...');

    try {
      // Sync favorites
      await this.syncFavorites();
      
      // Sync settings
      await this.syncSettings();
      
      // Sync user preferences
      await this.syncUserPreferences();
      
      // Process any queued operations
      await this.processSyncQueue();
      
      // Update last sync time
      this.lastSyncTime = new Date();
      await this.updateSyncConfig({ lastSyncTime: this.lastSyncTime.toISOString() });
      
      console.log('✅ Full sync completed successfully');
    } catch (error) {
      console.error('❌ Error during full sync:', error);
      this.queueSyncOperation('full_sync', { timestamp: Date.now(), error: error.message });
    } finally {
      this.isSyncing = false;
    }
  }

  // Sync favorites between local and cloud
  async syncFavorites() {
    try {
      const localFavorites = await OfflineStorageService.getFavorites();
      const cloudFavorites = await this.getCloudFavorites();
      
      // Merge favorites with conflict resolution
      const mergedFavorites = this.mergeFavorites(localFavorites, cloudFavorites);
      
      // Update local storage
      await OfflineStorageService.saveFavorites(mergedFavorites);
      
      // Upload to cloud if there are changes
      if (this.hasChanges(localFavorites, mergedFavorites)) {
        await this.uploadFavoritesToCloud(mergedFavorites);
      }
      
      console.log('💖 Favorites synced successfully');
    } catch (error) {
      console.error('❌ Error syncing favorites:', error);
      throw error;
    }
  }

  // Sync settings
  async syncSettings() {
    try {
      const localSettings = await OfflineStorageService.getSettings();
      const cloudSettings = await this.getCloudSettings();
      
      // Merge settings (cloud takes precedence for most settings)
      const mergedSettings = this.mergeSettings(localSettings, cloudSettings);
      
      // Update local storage
      await OfflineStorageService.updateSettings(mergedSettings);
      
      // Upload to cloud if there are changes
      if (this.hasChanges(localSettings, mergedSettings)) {
        await this.uploadSettingsToCloud(mergedSettings);
      }
      
      console.log('⚙️ Settings synced successfully');
    } catch (error) {
      console.error('❌ Error syncing settings:', error);
      throw error;
    }
  }

  // Sync user preferences
  async syncUserPreferences() {
    try {
      const localPrefs = await OfflineStorageService.getUserPreferences();
      const cloudPrefs = await this.getCloudUserPreferences();
      
      // Merge preferences
      const mergedPrefs = this.mergeUserPreferences(localPrefs, cloudPrefs);
      
      // Update local storage
      await OfflineStorageService.updateUserPreferences(mergedPrefs);
      
      // Upload to cloud if there are changes
      if (this.hasChanges(localPrefs, mergedPrefs)) {
        await this.uploadUserPreferencesToCloud(mergedPrefs);
      }
      
      console.log('👤 User preferences synced successfully');
    } catch (error) {
      console.error('❌ Error syncing user preferences:', error);
      throw error;
    }
  }

  // Cloud API methods (now using Supabase)
  async getCloudFavorites(userId) {
    try {
      const { data, error } = await SupabaseService.getFavorites(userId);
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching cloud favorites:', error);
      return [];
    }
  }

  async uploadFavoritesToCloud(userId, favorites) {
    try {
      // Get current favorites from Supabase
      const { data: currentFavorites } = await SupabaseService.getFavorites(userId);
      const currentHymnIds = currentFavorites?.map(fav => fav.hymn_id) || [];
      
      // Add new favorites
      for (const favorite of favorites) {
        if (!currentHymnIds.includes(favorite.id)) {
          await SupabaseService.addFavorite(userId, favorite.id);
        }
      }
      
      console.log('📤 Favorites synced to Supabase');
    } catch (error) {
      console.error('Error uploading favorites to cloud:', error);
      throw error;
    }
  }

  async getCloudSettings() {
    try {
      // For now, use local storage to simulate cloud storage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const cloudData = await AsyncStorage.getItem('cloud_settings');
      return cloudData ? JSON.parse(cloudData) : {};
    } catch (error) {
      console.error('Error fetching cloud settings:', error);
      return {};
    }
  }

  async uploadSettingsToCloud(settings) {
    try {
      // For now, save to local storage to simulate cloud upload
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem('cloud_settings', JSON.stringify(settings));
      console.log('📤 Settings saved locally (simulating cloud upload)');
    } catch (error) {
      console.error('Error uploading settings to cloud:', error);
      throw error;
    }
  }

  async getCloudUserPreferences() {
    try {
      // For now, use local storage to simulate cloud storage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const cloudData = await AsyncStorage.getItem('cloud_preferences');
      return cloudData ? JSON.parse(cloudData) : {};
    } catch (error) {
      console.error('Error fetching cloud preferences:', error);
      return {};
    }
  }

  async uploadUserPreferencesToCloud(preferences) {
    try {
      // For now, save to local storage to simulate cloud upload
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem('cloud_preferences', JSON.stringify(preferences));
      console.log('📤 User preferences saved locally (simulating cloud upload)');
    } catch (error) {
      console.error('Error uploading preferences to cloud:', error);
      throw error;
    }
  }

  // Note: makeApiCall method removed since we're using local storage for now
  // When you set up a real backend, you can add the API call methods here

  async getAuthToken() {
    // Placeholder - implement your authentication logic
    const token = await AsyncStorage.getItem('auth_token');
    return token || 'demo_token'; // Replace with actual token
  }

  // Merge strategies
  mergeFavorites(local, cloud) {
    const merged = [...local];
    
    cloud.forEach(cloudFavorite => {
      const localIndex = merged.findIndex(fav => fav.id === cloudFavorite.id);
      if (localIndex === -1) {
        // Add new favorite from cloud
        merged.push(cloudFavorite);
      } else {
        // Merge timestamps (keep the most recent)
        const localTime = new Date(merged[localIndex].addedAt || 0);
        const cloudTime = new Date(cloudFavorite.addedAt || 0);
        
        if (cloudTime > localTime) {
          merged[localIndex] = cloudFavorite;
        }
      }
    });

    return merged;
  }

  mergeSettings(local, cloud) {
    // Cloud settings take precedence for most values
    return {
      ...local,
      ...cloud,
      // Keep local preferences for certain settings
      offlineMode: local.offlineMode,
      syncEnabled: local.syncEnabled,
    };
  }

  mergeUserPreferences(local, cloud) {
    return {
      ...local,
      ...cloud,
      // Keep local backup info
      lastBackup: local.lastBackup,
    };
  }

  hasChanges(original, updated) {
    return JSON.stringify(original) !== JSON.stringify(updated);
  }

  // Queue operations for later sync
  queueSyncOperation(type, data) {
    this.syncQueue.push({
      type,
      data,
      timestamp: Date.now(),
      retries: 0,
    });
  }

  async processSyncQueue() {
    if (this.syncQueue.length === 0) {
      return;
    }

    console.log(`🔄 Processing ${this.syncQueue.length} queued sync operations...`);

    const processedQueue = [];
    
    for (const operation of this.syncQueue) {
      try {
        await this.processQueuedOperation(operation);
        console.log(`✅ Processed queued operation: ${operation.type}`);
      } catch (error) {
        console.error(`❌ Failed to process queued operation ${operation.type}:`, error);
        
        // Retry logic
        if (operation.retries < 3) {
          operation.retries++;
          processedQueue.push(operation);
        } else {
          console.warn(`⚠️ Max retries reached for operation: ${operation.type}`);
        }
      }
    }

    this.syncQueue = processedQueue;
  }

  async processQueuedOperation(operation) {
    switch (operation.type) {
      case 'favorites':
        await this.syncFavorites();
        break;
      case 'settings':
        await this.syncSettings();
        break;
      case 'preferences':
        await this.syncUserPreferences();
        break;
      case 'full_sync':
        await this.performFullSync();
        break;
      default:
        console.warn('Unknown queued operation type:', operation.type);
    }
  }

  async updateSyncConfig(updates) {
    try {
      const currentConfig = await AsyncStorage.getItem('sync_config');
      const config = currentConfig ? JSON.parse(currentConfig) : {};
      const updatedConfig = { ...config, ...updates };
      await AsyncStorage.setItem('sync_config', JSON.stringify(updatedConfig));
    } catch (error) {
      console.error('Error updating sync config:', error);
    }
  }

  // Public methods
  async forceSync() {
    console.log('🔄 Force sync requested...');
    await this.performFullSync();
  }

  async getSyncStatus() {
    return {
      isOnline: NetworkService.isConnected(),
      isSyncing: this.isSyncing,
      lastSyncTime: this.lastSyncTime,
      queuedOperations: this.syncQueue.length,
      syncInterval: this.syncInterval,
    };
  }

  async enableAutoSync() {
    await this.updateSyncConfig({ autoSync: true });
    if (NetworkService.isConnected()) {
      this.startPeriodicSync();
    }
  }

  async disableAutoSync() {
    await this.updateSyncConfig({ autoSync: false });
    this.stopPeriodicSync();
  }

  // Cleanup
  destroy() {
    this.stopPeriodicSync();
    this.syncQueue = [];
  }
}

export default new CloudSyncService();
