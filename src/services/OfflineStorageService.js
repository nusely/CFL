import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAllHymns } from '../data';

class OfflineStorageService {
  constructor() {
    this.storageKeys = {
      HYMN_DATA: 'hymn_data',
      FAVORITES: 'favorites',
      RECENT_HYMNS: 'recent_hymns',
      SEARCH_HISTORY: 'search_history',
      SETTINGS: 'settings',
      AUDIO_CACHE: 'audio_cache',
      USER_PREFERENCES: 'user_preferences',
    };
  }

  // Initialize offline storage with all necessary data
  async initializeOfflineStorage() {
    try {
      console.log('📱 Initializing offline storage...');
      
      // Store all hymn data locally
      await this.storeHymnData();
      
      // Initialize default settings if not exists
      await this.initializeDefaultSettings();
      
      // Initialize user preferences
      await this.initializeUserPreferences();
      
      console.log('✅ Offline storage initialized successfully');
      return true;
    } catch (error) {
      console.error('❌ Error initializing offline storage:', error);
      return false;
    }
  }

  async storeHymnData() {
    try {
      const hymns = getAllHymns();
      await AsyncStorage.setItem(this.storageKeys.HYMN_DATA, JSON.stringify(hymns));
      console.log(`📚 Stored ${hymns.length} hymns offline`);
    } catch (error) {
      console.error('Error storing hymn data:', error);
      throw error;
    }
  }

  async getHymnData() {
    try {
      const data = await AsyncStorage.getItem(this.storageKeys.HYMN_DATA);
      return data ? JSON.parse(data) : getAllHymns(); // Fallback to live data
    } catch (error) {
      console.error('Error getting hymn data:', error);
      return getAllHymns(); // Fallback to live data
    }
  }

  // Favorites management
  async getFavorites() {
    try {
      const data = await AsyncStorage.getItem(this.storageKeys.FAVORITES);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting favorites:', error);
      return [];
    }
  }

  async saveFavorites(favorites) {
    try {
      await AsyncStorage.setItem(this.storageKeys.FAVORITES, JSON.stringify(favorites));
      console.log(`💖 Saved ${favorites.length} favorites offline`);
    } catch (error) {
      console.error('Error saving favorites:', error);
      throw error;
    }
  }

  async addFavorite(hymn) {
    try {
      const favorites = await this.getFavorites();
      const exists = favorites.find(fav => fav.id === hymn.id);
      
      if (!exists) {
        favorites.push({
          ...hymn,
          addedAt: new Date().toISOString(),
        });
        await this.saveFavorites(favorites);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error adding favorite:', error);
      return false;
    }
  }

  async removeFavorite(hymnId) {
    try {
      const favorites = await this.getFavorites();
      const filtered = favorites.filter(fav => fav.id !== hymnId);
      await this.saveFavorites(filtered);
      return true;
    } catch (error) {
      console.error('Error removing favorite:', error);
      return false;
    }
  }

  // Recent hymns management
  async getRecentHymns() {
    try {
      const data = await AsyncStorage.getItem(this.storageKeys.RECENT_HYMNS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting recent hymns:', error);
      return [];
    }
  }

  async addRecentHymn(hymn) {
    try {
      const recent = await this.getRecentHymns();
      const exists = recent.find(h => h.id === hymn.id);
      
      if (exists) {
        // Remove existing entry
        const filtered = recent.filter(h => h.id !== hymn.id);
        // Add to beginning
        filtered.unshift({
          ...hymn,
          accessedAt: new Date().toISOString(),
        });
        await AsyncStorage.setItem(this.storageKeys.RECENT_HYMNS, JSON.stringify(filtered.slice(0, 50))); // Keep last 50
      } else {
        // Add new entry
        recent.unshift({
          ...hymn,
          accessedAt: new Date().toISOString(),
        });
        await AsyncStorage.setItem(this.storageKeys.RECENT_HYMNS, JSON.stringify(recent.slice(0, 50)));
      }
    } catch (error) {
      console.error('Error adding recent hymn:', error);
    }
  }

  // Search history management
  async getSearchHistory() {
    try {
      const data = await AsyncStorage.getItem(this.storageKeys.SEARCH_HISTORY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting search history:', error);
      return [];
    }
  }

  async addSearchHistory(searchTerm) {
    try {
      const history = await this.getSearchHistory();
      const filtered = history.filter(term => term !== searchTerm);
      filtered.unshift(searchTerm);
      await AsyncStorage.setItem(this.storageKeys.SEARCH_HISTORY, JSON.stringify(filtered.slice(0, 20))); // Keep last 20
    } catch (error) {
      console.error('Error adding search history:', error);
    }
  }

  async clearSearchHistory() {
    try {
      await AsyncStorage.removeItem(this.storageKeys.SEARCH_HISTORY);
    } catch (error) {
      console.error('Error clearing search history:', error);
    }
  }

  // Settings management
  async initializeDefaultSettings() {
    try {
      const existingSettings = await AsyncStorage.getItem(this.storageKeys.SETTINGS);
      if (!existingSettings) {
        const defaultSettings = {
          fontSize: 'medium',
          theme: 'light',
          autoPlay: false,
          offlineMode: true,
          syncEnabled: true,
          language: 'en',
          notifications: true,
        };
        await AsyncStorage.setItem(this.storageKeys.SETTINGS, JSON.stringify(defaultSettings));
        console.log('⚙️ Default settings initialized');
      }
    } catch (error) {
      console.error('Error initializing default settings:', error);
    }
  }

  async getSettings() {
    try {
      const data = await AsyncStorage.getItem(this.storageKeys.SETTINGS);
      return data ? JSON.parse(data) : {
        fontSize: 'medium',
        theme: 'light',
        autoPlay: false,
        offlineMode: true,
        syncEnabled: true,
        language: 'en',
        notifications: true,
      };
    } catch (error) {
      console.error('Error getting settings:', error);
      return {};
    }
  }

  async updateSettings(newSettings) {
    try {
      const currentSettings = await this.getSettings();
      const updatedSettings = { ...currentSettings, ...newSettings };
      await AsyncStorage.setItem(this.storageKeys.SETTINGS, JSON.stringify(updatedSettings));
      console.log('⚙️ Settings updated');
    } catch (error) {
      console.error('Error updating settings:', error);
      throw error;
    }
  }

  // User preferences management
  async initializeUserPreferences() {
    try {
      const existingPrefs = await AsyncStorage.getItem(this.storageKeys.USER_PREFERENCES);
      if (!existingPrefs) {
        const defaultPrefs = {
          favoriteCollections: [],
          preferredThemes: [],
          audioQuality: 'high',
          cacheSize: 100, // MB
          lastBackup: null,
        };
        await AsyncStorage.setItem(this.storageKeys.USER_PREFERENCES, JSON.stringify(defaultPrefs));
        console.log('👤 User preferences initialized');
      }
    } catch (error) {
      console.error('Error initializing user preferences:', error);
    }
  }

  async getUserPreferences() {
    try {
      const data = await AsyncStorage.getItem(this.storageKeys.USER_PREFERENCES);
      return data ? JSON.parse(data) : {
        favoriteCollections: [],
        preferredThemes: [],
        audioQuality: 'high',
        cacheSize: 100,
        lastBackup: null,
      };
    } catch (error) {
      console.error('Error getting user preferences:', error);
      return {};
    }
  }

  async updateUserPreferences(newPrefs) {
    try {
      const currentPrefs = await this.getUserPreferences();
      const updatedPrefs = { ...currentPrefs, ...newPrefs };
      await AsyncStorage.setItem(this.storageKeys.USER_PREFERENCES, JSON.stringify(updatedPrefs));
      console.log('👤 User preferences updated');
    } catch (error) {
      console.error('Error updating user preferences:', error);
      throw error;
    }
  }

  // Audio cache management
  async getAudioCache() {
    try {
      const data = await AsyncStorage.getItem(this.storageKeys.AUDIO_CACHE);
      return data ? JSON.parse(data) : {};
    } catch (error) {
      console.error('Error getting audio cache:', error);
      return {};
    }
  }

  async updateAudioCache(hymnId, audioData) {
    try {
      const cache = await this.getAudioCache();
      cache[hymnId] = {
        ...audioData,
        cachedAt: new Date().toISOString(),
      };
      await AsyncStorage.setItem(this.storageKeys.AUDIO_CACHE, JSON.stringify(cache));
    } catch (error) {
      console.error('Error updating audio cache:', error);
    }
  }

  // Storage management
  async getStorageInfo() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      let totalSize = 0;
      
      for (const key of keys) {
        const value = await AsyncStorage.getItem(key);
        totalSize += value ? value.length : 0;
      }
      
      return {
        totalKeys: keys.length,
        estimatedSize: totalSize,
        keys: keys,
      };
    } catch (error) {
      console.error('Error getting storage info:', error);
      return { totalKeys: 0, estimatedSize: 0, keys: [] };
    }
  }

  async clearAllData() {
    try {
      await AsyncStorage.clear();
      console.log('🗑️ All offline data cleared');
    } catch (error) {
      console.error('Error clearing all data:', error);
      throw error;
    }
  }

  async exportData() {
    try {
      const data = {};
      const keys = Object.values(this.storageKeys);
      
      for (const key of keys) {
        const value = await AsyncStorage.getItem(key);
        if (value) {
          data[key] = JSON.parse(value);
        }
      }
      
      return data;
    } catch (error) {
      console.error('Error exporting data:', error);
      throw error;
    }
  }

  async importData(data) {
    try {
      for (const [key, value] of Object.entries(data)) {
        await AsyncStorage.setItem(key, JSON.stringify(value));
      }
      console.log('📥 Data imported successfully');
    } catch (error) {
      console.error('Error importing data:', error);
      throw error;
    }
  }
}

export default new OfflineStorageService();
