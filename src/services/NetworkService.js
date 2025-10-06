import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';

class NetworkService {
  constructor() {
    this.isOnline = true;
    this.listeners = [];
    this.lastSyncTime = null;
    this.syncQueue = [];
    this.init();
  }

  async init() {
    // Get initial network state
    const state = await NetInfo.fetch();
    this.isOnline = state.isConnected && state.isInternetReachable;
    
    // Listen for network state changes
    NetInfo.addEventListener(state => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected && state.isInternetReachable;
      
      // Notify listeners of connectivity change
      this.notifyListeners({
        isOnline: this.isOnline,
        wasOnline,
        connectionType: state.type,
      });

      // If we just came back online, trigger sync
      if (!wasOnline && this.isOnline) {
        this.handleReconnection();
      }
    });

    // Load last sync time
    try {
      const lastSync = await AsyncStorage.getItem('last_sync_time');
      this.lastSyncTime = lastSync ? new Date(lastSync) : null;
    } catch (error) {
      console.error('Error loading last sync time:', error);
    }
  }

  addListener(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  notifyListeners(data) {
    this.listeners.forEach(listener => {
      try {
        listener(data);
      } catch (error) {
        console.error('Error in network listener:', error);
      }
    });
  }

  isConnected() {
    return this.isOnline;
  }

  async handleReconnection() {
    console.log('🔄 Network reconnected, syncing data...');
    
    // Sync favorites
    await this.syncFavorites();
    
    // Process any queued operations
    await this.processSyncQueue();
    
    // Update last sync time
    this.lastSyncTime = new Date();
    await AsyncStorage.setItem('last_sync_time', this.lastSyncTime.toISOString());
  }

  async syncFavorites() {
    if (!this.isOnline) {
      console.log('📴 Offline - queuing favorites sync');
      this.syncQueue.push({ type: 'favorites', timestamp: Date.now() });
      return;
    }

    try {
      // Get local favorites
      const localFavorites = await AsyncStorage.getItem('favorites');
      const favorites = localFavorites ? JSON.parse(localFavorites) : [];

      // Get cloud favorites (placeholder - would integrate with your backend)
      const cloudFavorites = await this.getCloudFavorites();

      // Merge and sync
      const mergedFavorites = this.mergeFavorites(favorites, cloudFavorites);
      
      // Save merged favorites locally
      await AsyncStorage.setItem('favorites', JSON.stringify(mergedFavorites));
      
      // Upload to cloud (placeholder)
      await this.uploadFavoritesToCloud(mergedFavorites);

      console.log('✅ Favorites synced successfully');
    } catch (error) {
      console.error('❌ Error syncing favorites:', error);
    }
  }

  async getCloudFavorites() {
    // Placeholder - integrate with your cloud backend
    // This would make an API call to your backend
    try {
      const cloudData = await AsyncStorage.getItem('cloud_favorites');
      return cloudData ? JSON.parse(cloudData) : [];
    } catch (error) {
      console.error('Error getting cloud favorites:', error);
      return [];
    }
  }

  async uploadFavoritesToCloud(favorites) {
    // Placeholder - integrate with your cloud backend
    // This would upload favorites to your backend
    try {
      await AsyncStorage.setItem('cloud_favorites', JSON.stringify(favorites));
      console.log('📤 Favorites uploaded to cloud');
    } catch (error) {
      console.error('Error uploading favorites to cloud:', error);
    }
  }

  mergeFavorites(local, cloud) {
    // Simple merge strategy - in production, you'd want more sophisticated conflict resolution
    const merged = [...local];
    
    cloud.forEach(cloudFavorite => {
      const exists = merged.find(fav => fav.id === cloudFavorite.id);
      if (!exists) {
        merged.push(cloudFavorite);
      }
    });

    return merged;
  }

  async processSyncQueue() {
    if (!this.isOnline || this.syncQueue.length === 0) {
      return;
    }

    console.log(`🔄 Processing ${this.syncQueue.length} queued sync operations...`);

    for (const operation of this.syncQueue) {
      try {
        switch (operation.type) {
          case 'favorites':
            await this.syncFavorites();
            break;
          // Add other sync operations here
          default:
            console.warn('Unknown sync operation:', operation.type);
        }
      } catch (error) {
        console.error(`Error processing sync operation ${operation.type}:`, error);
      }
    }

    // Clear processed operations
    this.syncQueue = [];
  }

  getLastSyncTime() {
    return this.lastSyncTime;
  }

  async getSyncStatus() {
    return {
      isOnline: this.isOnline,
      lastSyncTime: this.lastSyncTime,
      pendingSyncOperations: this.syncQueue.length,
    };
  }
}

export default new NetworkService();
