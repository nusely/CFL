/**
 * UserDataService - Database-First User Data Management
 * 
 * PHILOSOPHY:
 * - For AUTHENTICATED users: Supabase is PRIMARY, AsyncStorage is CACHE
 * - For GUEST users: AsyncStorage is ONLY storage
 * - Always try database first, fall back to local if needed
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import SupabaseService from './SupabaseService';

// Generate user-specific storage keys to prevent data mixing between users
const STORAGE_KEYS = {
  FAVORITES: (userId) => userId ? `favorites_${userId}` : 'favorites_guest',
  RECENT: (userId) => userId ? `recent_${userId}` : 'recent_guest',
  SETTINGS: (userId) => userId ? `settings_${userId}` : 'settings_guest',
  CURRENT_USER_ID: 'current_user_id',
};

class UserDataService {
  /**
   * Initialize user data - Load from database if authenticated
   */
  async initializeUserData() {
    try {
      console.log('🔄 Initializing user data...');
      
      // Check if user is authenticated
      const { user, error } = await SupabaseService.getCurrentUser();
      console.log('🔍 Current user check:', { user: user ? `${user.email} (${user.id})` : 'null', error });
      
      if (user) {
        console.log('👤 User authenticated, loading from database...');
        return await this.loadFromDatabase(user.id);
      } else {
        console.log('👤 Guest user, loading from local storage...');
        return await this.loadFromLocal();
      }
    } catch (error) {
      console.error('❌ Error initializing user data:', error);
      // Fall back to local storage
      return await this.loadFromLocal();
    }
  }

  /**
   * Load all user data from database
   */
  async loadFromDatabase(userId) {
    try {
      console.log('📥 Loading data from database for user:', userId);
      
      // Load favorites
      const { data: favoritesData, error: favError } = await SupabaseService.getUserFavorites(userId);
      console.log('🔍 Favorites query result:', { favoritesData, favError });
      const favorites = favoritesData ? favoritesData.map(f => f.hymn_id) : [];
      console.log(`✅ Loaded ${favorites.length} favorites from database`);
      
      // Load recent hymns (from user_activity)
      const { data: activityData, error: actError } = await SupabaseService.getUserActivity(userId, 20);
      const recent = activityData ? activityData.map(a => a.hymn_id).filter((id, index, self) => self.indexOf(id) === index) : [];
      console.log(`✅ Loaded ${recent.length} recent hymns from database`);
      
      // Load user settings
      const { data: settingsData, error: setError } = await SupabaseService.getUserSettings(userId);
      const settings = settingsData || this.getDefaultSettings();
      console.log('✅ Loaded settings from database');
      
      // IMPORTANT: Replace (not merge) local cache with database data
      // This ensures database is source of truth
      await this.cacheToLocal(favorites, recent, settings, userId);
      
      // Store current user ID
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, userId);
      
      console.log(`✅ Database data cached locally for user: ${userId} (replaced old data)`);
      
      return {
        favorites,
        recent: recent.slice(0, 20), // Limit to 20 most recent
        settings,
        source: 'database'
      };
    } catch (error) {
      console.error('❌ Error loading from database:', error);
      // Fall back to local storage
      return await this.loadFromLocal();
    }
  }

  /**
   * Load all user data from local storage (for guests or fallback)
   */
  async loadFromLocal(userId = null) {
    try {
      console.log('📱 Loading data from local storage...');
      
      const favoritesStr = await AsyncStorage.getItem(STORAGE_KEYS.FAVORITES(userId));
      const recentStr = await AsyncStorage.getItem(STORAGE_KEYS.RECENT(userId));
      const settingsStr = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS(userId));
      
      const favorites = favoritesStr ? JSON.parse(favoritesStr) : [];
      const recent = recentStr ? JSON.parse(recentStr) : [];
      const settings = settingsStr ? JSON.parse(settingsStr) : this.getDefaultSettings();
      
      console.log(`✅ Loaded from local${userId ? ` (user: ${userId})` : ' (guest)'}: ${favorites.length} favorites, ${recent.length} recent`);
      
      return {
        favorites,
        recent,
        settings,
        source: 'local'
      };
    } catch (error) {
      console.error('❌ Error loading from local storage:', error);
      return {
        favorites: [],
        recent: [],
        settings: this.getDefaultSettings(),
        source: 'default'
      };
    }
  }

  /**
   * Cache data to local storage (user-specific keys)
   */
  async cacheToLocal(favorites, recent, settings, userId = null) {
    try {
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.FAVORITES(userId), JSON.stringify(favorites)],
        [STORAGE_KEYS.RECENT(userId), JSON.stringify(recent)],
        [STORAGE_KEYS.SETTINGS(userId), JSON.stringify(settings)],
      ]);
      console.log(`✅ Cached data to local storage${userId ? ` (user: ${userId})` : ' (guest)'}`);
    } catch (error) {
      console.error('⚠️ Failed to cache to local:', error);
    }
  }

  /**
   * Add favorite - Database first for auth users
   */
  async addFavorite(hymnId) {
    try {
      // Validate hymnId is an integer (not UUID string from old data)
      const validHymnId = typeof hymnId === 'number' ? hymnId : parseInt(hymnId);
      if (isNaN(validHymnId) || !Number.isInteger(validHymnId)) {
        console.warn(`⚠️ Invalid hymn ID (skipping): ${hymnId}`);
        return { success: false, error: 'Invalid hymn ID (UUID from old data)' };
      }
      
      const { user } = await SupabaseService.getCurrentUser();
      const userId = user?.id || null;
      
      if (user) {
        // Database first
        console.log('💾 Adding favorite to database:', validHymnId);
        const { error } = await SupabaseService.addFavorite(user.id, validHymnId);
        if (error) throw error;
        
        // Update local cache with user-specific key (use validated ID)
        const current = await this.getFavoritesFromLocal(userId);
        if (!current.includes(validHymnId)) {
          current.push(validHymnId);
          await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES(userId), JSON.stringify(current));
        }
        
        console.log('✅ Favorite added to database and cache');
        return { success: true };
      } else {
        // Local only for guests
        console.log('💾 Adding favorite to local storage (guest):', validHymnId);
        const current = await this.getFavoritesFromLocal(null);
        if (!current.includes(validHymnId)) {
          current.push(validHymnId);
          await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES(null), JSON.stringify(current));
        }
        return { success: true };
      }
    } catch (error) {
      console.error('❌ Error adding favorite:', error);
      return { success: false, error };
    }
  }

  /**
   * Remove favorite - Database first for auth users
   */
  async removeFavorite(hymnId) {
    try {
      const { user } = await SupabaseService.getCurrentUser();
      const userId = user?.id || null;
      
      if (user) {
        // Database first
        console.log('💾 Removing favorite from database:', hymnId);
        const { error } = await SupabaseService.removeFavorite(user.id, hymnId);
        if (error) throw error;
        
        // Update local cache with user-specific key
        const current = await this.getFavoritesFromLocal(userId);
        const updated = current.filter(id => id !== hymnId);
        await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES(userId), JSON.stringify(updated));
        
        console.log('✅ Favorite removed from database and cache');
        return { success: true };
      } else {
        // Local only for guests
        console.log('💾 Removing favorite from local storage (guest):', hymnId);
        const current = await this.getFavoritesFromLocal(null);
        const updated = current.filter(id => id !== hymnId);
        await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES(null), JSON.stringify(updated));
        return { success: true };
      }
    } catch (error) {
      console.error('❌ Error removing favorite:', error);
      return { success: false, error };
    }
  }

  /**
   * Add to recent hymns - Database first for auth users
   */
  async addRecent(hymnId) {
    try {
      // Validate hymnId is an integer (not UUID string from old data)
      const validHymnId = typeof hymnId === 'number' ? hymnId : parseInt(hymnId);
      if (isNaN(validHymnId) || !Number.isInteger(validHymnId)) {
        console.warn(`⚠️ Invalid hymn ID for recent (skipping): ${hymnId}`);
        return { success: false, error: 'Invalid hymn ID (UUID from old data)' };
      }
      
      const { user } = await SupabaseService.getCurrentUser();
      const userId = user?.id || null;
      
      if (user) {
        // Database first - track as user activity
        await SupabaseService.trackInteraction(user.id, validHymnId, 'view', {
          timestamp: new Date().toISOString()
        });
      }
      
      // Always update local cache (for quick access) with user-specific key
      const current = await this.getRecentFromLocal(userId);
      const updated = [validHymnId, ...current.filter(id => id !== validHymnId)].slice(0, 20);
      await AsyncStorage.setItem(STORAGE_KEYS.RECENT(userId), JSON.stringify(updated));
      
      return { success: true };
    } catch (error) {
      console.error('❌ Error adding recent:', error);
      return { success: false, error };
    }
  }

  /**
   * Update settings - Database first for auth users
   */
  async updateSettings(settings) {
    try {
      const { user } = await SupabaseService.getCurrentUser();
      const userId = user?.id || null;
      
      if (user) {
        // Database first
        console.log('💾 Updating settings in database');
        await SupabaseService.updateUserSettings(user.id, settings);
      }
      
      // Always update local cache with user-specific key
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS(userId), JSON.stringify(settings));
      console.log('✅ Settings updated');
      
      return { success: true };
    } catch (error) {
      console.error('❌ Error updating settings:', error);
      return { success: false, error };
    }
  }

  /**
   * Get favorites from local storage (user-specific)
   */
  async getFavoritesFromLocal(userId = null) {
    try {
      const str = await AsyncStorage.getItem(STORAGE_KEYS.FAVORITES(userId));
      return str ? JSON.parse(str) : [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Get recent from local storage (user-specific)
   */
  async getRecentFromLocal(userId = null) {
    try {
      const str = await AsyncStorage.getItem(STORAGE_KEYS.RECENT(userId));
      return str ? JSON.parse(str) : [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Clear all user data (on logout or reset)
   * This clears data for the current user AND guest data
   */
  async clearAllData() {
    try {
      const { user } = await SupabaseService.getCurrentUser();
      const userId = user?.id || null;
      
      // Clear current user's data
      const keysToRemove = [
        STORAGE_KEYS.FAVORITES(userId),
        STORAGE_KEYS.RECENT(userId),
        STORAGE_KEYS.SETTINGS(userId),
        STORAGE_KEYS.CURRENT_USER_ID,
      ];
      
      // Also clear guest data (in case switching between guest and logged-in)
      if (userId) {
        keysToRemove.push(STORAGE_KEYS.FAVORITES(null));
        keysToRemove.push(STORAGE_KEYS.RECENT(null));
        keysToRemove.push(STORAGE_KEYS.SETTINGS(null));
      }
      
      await AsyncStorage.multiRemove(keysToRemove);
      console.log(`✅ All user data cleared${userId ? ` (user: ${userId})` : ' (guest)'}`);
      return { success: true };
    } catch (error) {
      console.error('❌ Error clearing data:', error);
      return { success: false, error };
    }
  }

  /**
   * Get default settings
   */
  getDefaultSettings() {
    return {
      isDarkMode: false,
      fontSize: 'medium',
      showVerseNumbers: true,
      showChorus: true,
      autoScroll: false,
    };
  }

  /**
   * Reload data from database (force refresh)
   */
  async reloadFromDatabase() {
    try {
      const { user } = await SupabaseService.getCurrentUser();
      if (user) {
        return await this.loadFromDatabase(user.id);
      }
      return await this.loadFromLocal();
    } catch (error) {
      console.error('❌ Error reloading from database:', error);
      return await this.loadFromLocal();
    }
  }
}

export default new UserDataService();
