import AsyncStorage from '@react-native-async-storage/async-storage';

class CacheService {
  constructor() {
    this.cachePrefix = 'cfl_hymnal_cache_';
    this.defaultTTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    this.maxCacheSize = 50 * 1024 * 1024; // 50MB max cache size
  }

  // Generate cache key
  generateKey(key) {
    return `${this.cachePrefix}${key}`;
  }

  // Set cache with TTL
  async set(key, value, ttl = this.defaultTTL) {
    try {
      const cacheItem = {
        value,
        timestamp: Date.now(),
        ttl,
        size: JSON.stringify(value).length,
      };

      await AsyncStorage.setItem(
        this.generateKey(key),
        JSON.stringify(cacheItem)
      );

      // Update cache metadata
      await this.updateCacheMetadata(key, cacheItem.size);
    } catch (error) {
      console.warn('Cache set error:', error);
    }
  }

  // Get cache item
  async get(key) {
    try {
      const cached = await AsyncStorage.getItem(this.generateKey(key));
      
      if (!cached) return null;

      const cacheItem = JSON.parse(cached);
      
      // Check if expired
      if (this.isExpired(cacheItem)) {
        await this.delete(key);
        return null;
      }

      return cacheItem.value;
    } catch (error) {
      console.warn('Cache get error:', error);
      return null;
    }
  }

  // Check if cache item is expired
  isExpired(cacheItem) {
    const now = Date.now();
    return now - cacheItem.timestamp > cacheItem.ttl;
  }

  // Delete cache item
  async delete(key) {
    try {
      await AsyncStorage.removeItem(this.generateKey(key));
      await this.updateCacheMetadata(key, 0, true);
    } catch (error) {
      console.warn('Cache delete error:', error);
    }
  }

  // Clear all cache
  async clear() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.cachePrefix));
      await AsyncStorage.multiRemove(cacheKeys);
      
      // Clear metadata
      await AsyncStorage.removeItem(`${this.cachePrefix}metadata`);
    } catch (error) {
      console.warn('Cache clear error:', error);
    }
  }

  // Update cache metadata
  async updateCacheMetadata(key, size, isDelete = false) {
    try {
      const metadataKey = `${this.cachePrefix}metadata`;
      const existingMetadata = await AsyncStorage.getItem(metadataKey);
      
      let metadata = existingMetadata ? JSON.parse(existingMetadata) : {
        totalSize: 0,
        itemCount: 0,
        items: {},
      };

      if (isDelete) {
        if (metadata.items[key]) {
          metadata.totalSize -= metadata.items[key].size;
          delete metadata.items[key];
          metadata.itemCount--;
        }
      } else {
        if (metadata.items[key]) {
          metadata.totalSize -= metadata.items[key].size;
        }
        metadata.items[key] = { size, timestamp: Date.now() };
        metadata.totalSize += size;
        if (!metadata.items[key]) {
          metadata.itemCount++;
        }
      }

      // Check if we need to clean up old items
      if (metadata.totalSize > this.maxCacheSize) {
        await this.cleanupOldItems(metadata);
      }

      await AsyncStorage.setItem(metadataKey, JSON.stringify(metadata));
    } catch (error) {
      console.warn('Cache metadata update error:', error);
    }
  }

  // Clean up old items when cache is too large
  async cleanupOldItems(metadata) {
    try {
      const items = Object.entries(metadata.items)
        .sort(([,a], [,b]) => a.timestamp - b.timestamp);

      let removedSize = 0;
      const itemsToRemove = [];

      for (const [key, item] of items) {
        if (metadata.totalSize - removedSize <= this.maxCacheSize * 0.8) break;
        
        itemsToRemove.push(key);
        removedSize += item.size;
      }

      // Remove old items
      for (const key of itemsToRemove) {
        await this.delete(key);
      }

      console.log(`Cache cleanup: removed ${itemsToRemove.length} items, freed ${removedSize} bytes`);
    } catch (error) {
      console.warn('Cache cleanup error:', error);
    }
  }

  // Get cache statistics
  async getStats() {
    try {
      const metadataKey = `${this.cachePrefix}metadata`;
      const metadata = await AsyncStorage.getItem(metadataKey);
      
      if (!metadata) {
        return { totalSize: 0, itemCount: 0, items: {} };
      }

      return JSON.parse(metadata);
    } catch (error) {
      console.warn('Cache stats error:', error);
      return { totalSize: 0, itemCount: 0, items: {} };
    }
  }

  // Cache hymn data with smart invalidation
  async cacheHymnData(hymnId, hymnData) {
    const key = `hymn_${hymnId}`;
    await this.set(key, hymnData, this.defaultTTL);
  }

  async getCachedHymnData(hymnId) {
    const key = `hymn_${hymnId}`;
    return await this.get(key);
  }

  // Cache search results
  async cacheSearchResults(query, results) {
    const key = `search_${query.toLowerCase().replace(/\s+/g, '_')}`;
    await this.set(key, results, 60 * 60 * 1000); // 1 hour TTL for search results
  }

  async getCachedSearchResults(query) {
    const key = `search_${query.toLowerCase().replace(/\s+/g, '_')}`;
    return await this.get(key);
  }

  // Cache audio metadata
  async cacheAudioMetadata(hymnId, audioData) {
    const key = `audio_${hymnId}`;
    await this.set(key, audioData, 7 * 24 * 60 * 60 * 1000); // 7 days TTL for audio metadata
  }

  async getCachedAudioMetadata(hymnId) {
    const key = `audio_${hymnId}`;
    return await this.get(key);
  }
}

// Export singleton instance
export default new CacheService();
