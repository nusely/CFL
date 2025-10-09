/**
 * Clear AsyncStorage Cache Utility
 * 
 * This utility clears all cached data from AsyncStorage
 * Useful after database schema changes or fresh starts
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

class ClearCacheUtility {
  /**
   * Clear all AsyncStorage data
   */
  static async clearAllData() {
    try {
      console.log('🧹 Clearing all AsyncStorage data...');
      
      // Get all keys
      const allKeys = await AsyncStorage.getAllKeys();
      console.log('📋 Found keys to clear:', allKeys);
      
      if (allKeys.length > 0) {
        // Clear all keys
        await AsyncStorage.multiRemove(allKeys);
        console.log('✅ Cleared all AsyncStorage data');
      } else {
        console.log('ℹ️ No AsyncStorage data to clear');
      }
      
      return { success: true, clearedKeys: allKeys.length };
    } catch (error) {
      console.error('❌ Error clearing AsyncStorage:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clear specific cache keys
   */
  static async clearSpecificKeys(keys) {
    try {
      console.log('🧹 Clearing specific AsyncStorage keys:', keys);
      
      // Remove specific keys
      await AsyncStorage.multiRemove(keys);
      console.log('✅ Cleared specific AsyncStorage keys');
      
      return { success: true, clearedKeys: keys.length };
    } catch (error) {
      console.error('❌ Error clearing specific keys:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clear search-related cache
   */
  static async clearSearchCache() {
    const searchKeys = [
      'recent_searches',
      'search_cache',
      'suggestions_cache',
      'favorites', // Global favorites key from OfflineStorageService
      'recent_hymns', // Global recent hymns key
      'settings', // Global settings key
      'user_preferences' // Global user preferences key
    ];
    
    return await this.clearSpecificKeys(searchKeys);
  }

  /**
   * Clear user-related cache (but keep app settings)
   */
  static async clearUserCache() {
    const userKeys = [
      'favorites_guest',
      'recent_guest', 
      'settings_guest',
      'favorites_*',
      'recent_*',
      'settings_*',
      'current_user_id'
    ];
    
    try {
      // Get all keys first
      const allKeys = await AsyncStorage.getAllKeys();
      
      // Filter keys that match user patterns
      const keysToRemove = allKeys.filter(key => 
        userKeys.some(pattern => {
          if (pattern.includes('*')) {
            const prefix = pattern.replace('*', '');
            return key.startsWith(prefix);
          }
          return key === pattern;
        })
      );
      
      console.log('🧹 Clearing user cache keys:', keysToRemove);
      
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
        console.log('✅ Cleared user cache');
      }
      
      return { success: true, clearedKeys: keysToRemove.length };
    } catch (error) {
      console.error('❌ Error clearing user cache:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Show current AsyncStorage contents
   */
  static async showCurrentData() {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      console.log('📋 Current AsyncStorage keys:', allKeys);
      
      // Show data for each key
      for (const key of allKeys) {
        try {
          const value = await AsyncStorage.getItem(key);
          console.log(`📄 ${key}:`, value ? value.substring(0, 100) + '...' : 'null');
        } catch (error) {
          console.log(`❌ Error reading ${key}:`, error.message);
        }
      }
      
      return { success: true, keys: allKeys };
    } catch (error) {
      console.error('❌ Error showing AsyncStorage data:', error);
      return { success: false, error: error.message };
    }
  }
}

export default ClearCacheUtility;
