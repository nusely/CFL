import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * HymnCacheService - Smart caching for hymns
 * 
 * Features:
 * - Cache hymns locally for instant loading
 * - Timestamp-based cache validation
 * - Background sync for updates
 * - Offline support
 */

const CACHE_KEYS = {
  HYMNS: '@cfl_cached_hymns',
  METADATA: '@cfl_cache_metadata',
};

// Cache validity period (24 hours)
const CACHE_VALIDITY_HOURS = 24;

class HymnCacheService {
  /**
   * Cache hymns to AsyncStorage
   */
  static async cacheHymns(hymns) {
    try {
      const metadata = {
        lastUpdated: new Date().toISOString(),
        hymnCount: hymns.length,
        version: '1.0',
      };

      await AsyncStorage.multiSet([
        [CACHE_KEYS.HYMNS, JSON.stringify(hymns)],
        [CACHE_KEYS.METADATA, JSON.stringify(metadata)],
      ]);

      console.log(`✅ Cached ${hymns.length} hymns at ${metadata.lastUpdated}`);
      return { success: true, metadata };
    } catch (error) {
      console.error('❌ Error caching hymns:', error);
      return { success: false, error };
    }
  }

  /**
   * Get cached hymns from AsyncStorage
   */
  static async getCachedHymns() {
    try {
      const [hymnsJson, metadataJson] = await AsyncStorage.multiGet([
        CACHE_KEYS.HYMNS,
        CACHE_KEYS.METADATA,
      ]);

      const cachedHymns = hymnsJson[1] ? JSON.parse(hymnsJson[1]) : null;
      const metadata = metadataJson[1] ? JSON.parse(metadataJson[1]) : null;

      if (!cachedHymns || !metadata) {
        console.log('ℹ️ No cached hymns found');
        return { success: false, data: null };
      }

      console.log(`📦 Found ${cachedHymns.length} cached hymns (Last updated: ${metadata.lastUpdated})`);
      
      return {
        success: true,
        data: cachedHymns,
        metadata,
      };
    } catch (error) {
      console.error('❌ Error reading cached hymns:', error);
      return { success: false, error };
    }
  }

  /**
   * Check if cache is still valid (within validity period)
   */
  static async isCacheValid() {
    try {
      const metadataJson = await AsyncStorage.getItem(CACHE_KEYS.METADATA);
      
      if (!metadataJson) {
        return false;
      }

      const metadata = JSON.parse(metadataJson);
      const lastUpdated = new Date(metadata.lastUpdated);
      const now = new Date();
      const hoursSinceUpdate = (now - lastUpdated) / (1000 * 60 * 60);

      const isValid = hoursSinceUpdate < CACHE_VALIDITY_HOURS;
      
      if (isValid) {
        console.log(`✅ Cache is valid (${hoursSinceUpdate.toFixed(1)} hours old)`);
      } else {
        console.log(`⚠️ Cache is stale (${hoursSinceUpdate.toFixed(1)} hours old)`);
      }

      return isValid;
    } catch (error) {
      console.error('❌ Error checking cache validity:', error);
      return false;
    }
  }

  /**
   * Get cache metadata (timestamp, count, etc.)
   */
  static async getCacheInfo() {
    try {
      const metadataJson = await AsyncStorage.getItem(CACHE_KEYS.METADATA);
      
      if (!metadataJson) {
        return null;
      }

      const metadata = JSON.parse(metadataJson);
      const lastUpdated = new Date(metadata.lastUpdated);
      const now = new Date();
      const hoursSinceUpdate = (now - lastUpdated) / (1000 * 60 * 60);

      return {
        ...metadata,
        hoursSinceUpdate: hoursSinceUpdate.toFixed(1),
        isValid: hoursSinceUpdate < CACHE_VALIDITY_HOURS,
      };
    } catch (error) {
      console.error('❌ Error getting cache info:', error);
      return null;
    }
  }

  /**
   * Clear cache
   */
  static async clearCache() {
    try {
      await AsyncStorage.multiRemove([
        CACHE_KEYS.HYMNS,
        CACHE_KEYS.METADATA,
      ]);

      console.log('✅ Cache cleared');
      return { success: true };
    } catch (error) {
      console.error('❌ Error clearing cache:', error);
      return { success: false, error };
    }
  }

  /**
   * Check if updates are available (compare counts)
   * This is a lightweight check before doing a full sync
   */
  static async hasUpdatesAvailable(currentCount) {
    try {
      const metadata = await AsyncStorage.getItem(CACHE_KEYS.METADATA);
      
      if (!metadata) {
        return true; // No cache, so updates available
      }

      const { hymnCount } = JSON.parse(metadata);
      const hasUpdates = currentCount !== hymnCount;

      if (hasUpdates) {
        console.log(`🔔 Updates available! Cached: ${hymnCount}, Current: ${currentCount}`);
      }

      return hasUpdates;
    } catch (error) {
      console.error('❌ Error checking for updates:', error);
      return false;
    }
  }

  /**
   * Force refresh cache (clear and re-cache)
   */
  static async forceRefresh(hymns) {
    try {
      await this.clearCache();
      return await this.cacheHymns(hymns);
    } catch (error) {
      console.error('❌ Error force refreshing cache:', error);
      return { success: false, error };
    }
  }
}

export default HymnCacheService;



