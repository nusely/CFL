import AsyncStorage from '@react-native-async-storage/async-storage';

class LocalAnalyticsService {
  constructor() {
    this.PLAY_COUNT_PREFIX = 'play_count_';
    this.RECENT_PLAYS_KEY = 'recent_plays';
    this.LAST_PLAY_PREFIX = 'last_play_';
    this.MAX_RECENT_PLAYS = 50;
    this.MAX_MOST_PLAYED = 20;
  }

  /**
   * Track a hymn play event
   * @param {string} hymnId - The ID of the hymn being played
   * @param {number} duration - Duration of play in milliseconds (optional)
   */
  async trackPlay(hymnId, duration = 0) {
    try {
      // Increment play count
      const playCount = await this.getPlayCount(hymnId);
      await AsyncStorage.setItem(
        `${this.PLAY_COUNT_PREFIX}${hymnId}`,
        (playCount + 1).toString()
      );

      // Update recent plays
      await this.addToRecentPlays(hymnId);

      // Update last played timestamp
      await AsyncStorage.setItem(
        `${this.LAST_PLAY_PREFIX}${hymnId}`,
        Date.now().toString()
      );

      // Store play duration if provided
      if (duration > 0) {
        await this.trackPlayDuration(hymnId, duration);
      }

      console.log(`✅ Tracked play for hymn ${hymnId}`);
    } catch (error) {
      console.error('❌ Failed to track play:', error);
    }
  }

  /**
   * Get play count for a specific hymn
   * @param {string} hymnId - The ID of the hymn
   * @returns {Promise<number>} - Play count
   */
  async getPlayCount(hymnId) {
    try {
      const count = await AsyncStorage.getItem(`${this.PLAY_COUNT_PREFIX}${hymnId}`);
      return count ? parseInt(count, 10) : 0;
    } catch (error) {
      console.error('❌ Failed to get play count:', error);
      return 0;
    }
  }

  /**
   * Add hymn to recent plays list
   * @param {string} hymnId - The ID of the hymn
   */
  async addToRecentPlays(hymnId) {
    try {
      const recentPlays = await this.getRecentPlays();
      // Remove if already exists to move to top
      const filteredRecent = recentPlays.filter(id => id !== hymnId);
      // Add to beginning and limit size
      const updatedRecent = [hymnId, ...filteredRecent].slice(0, this.MAX_RECENT_PLAYS);
      await AsyncStorage.setItem(this.RECENT_PLAYS_KEY, JSON.stringify(updatedRecent));
    } catch (error) {
      console.error('❌ Failed to add to recent plays:', error);
    }
  }

  /**
   * Get recent plays list
   * @param {number} limit - Maximum number of recent plays to return
   * @returns {Promise<Array<string>>} - Array of hymn IDs
   */
  async getRecentPlays(limit = 20) {
    try {
      const recent = await AsyncStorage.getItem(this.RECENT_PLAYS_KEY);
      const recentPlays = recent ? JSON.parse(recent) : [];
      return recentPlays.slice(0, limit);
    } catch (error) {
      console.error('❌ Failed to get recent plays:', error);
      return [];
    }
  }

  /**
   * Get most played hymns
   * @param {number} limit - Maximum number of hymns to return
   * @returns {Promise<Array<{hymnId: string, count: number}>>} - Array of most played hymns
   */
  async getMostPlayed(limit = 10) {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const playCountKeys = allKeys.filter(key => key.startsWith(this.PLAY_COUNT_PREFIX));
      
      const playCounts = await Promise.all(
        playCountKeys.map(async (key) => {
          const hymnId = key.replace(this.PLAY_COUNT_PREFIX, '');
          const count = await this.getPlayCount(hymnId);
          return { hymnId, count };
        })
      );

      // Sort by play count (descending) and limit results
      return playCounts
        .filter(item => item.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
    } catch (error) {
      console.error('❌ Failed to get most played:', error);
      return [];
    }
  }

  /**
   * Get play statistics for a hymn
   * @param {string} hymnId - The ID of the hymn
   * @returns {Promise<Object>} - Play statistics
   */
  async getHymnStats(hymnId) {
    try {
      const playCount = await this.getPlayCount(hymnId);
      const lastPlay = await AsyncStorage.getItem(`${this.LAST_PLAY_PREFIX}${hymnId}`);
      const lastPlayTime = lastPlay ? parseInt(lastPlay, 10) : null;

      return {
        playCount,
        lastPlayTime,
        lastPlayDate: lastPlayTime ? new Date(lastPlayTime) : null,
        isRecentlyPlayed: lastPlayTime ? (Date.now() - lastPlayTime) < (24 * 60 * 60 * 1000) : false // Within 24 hours
      };
    } catch (error) {
      console.error('❌ Failed to get hymn stats:', error);
      return {
        playCount: 0,
        lastPlayTime: null,
        lastPlayDate: null,
        isRecentlyPlayed: false
      };
    }
  }

  /**
   * Track play duration for analytics
   * @param {string} hymnId - The ID of the hymn
   * @param {number} duration - Duration in milliseconds
   */
  async trackPlayDuration(hymnId, duration) {
    try {
      const durationKey = `duration_${hymnId}`;
      const existingDurations = await AsyncStorage.getItem(durationKey);
      const durations = existingDurations ? JSON.parse(existingDurations) : [];
      
      // Add new duration and keep only last 10
      durations.push(duration);
      const recentDurations = durations.slice(-10);
      
      await AsyncStorage.setItem(durationKey, JSON.stringify(recentDurations));
    } catch (error) {
      console.error('❌ Failed to track play duration:', error);
    }
  }

  /**
   * Get average play duration for a hymn
   * @param {string} hymnId - The ID of the hymn
   * @returns {Promise<number>} - Average duration in milliseconds
   */
  async getAveragePlayDuration(hymnId) {
    try {
      const durationKey = `duration_${hymnId}`;
      const durations = await AsyncStorage.getItem(durationKey);
      
      if (!durations) return 0;
      
      const durationArray = JSON.parse(durations);
      const totalDuration = durationArray.reduce((sum, duration) => sum + duration, 0);
      return totalDuration / durationArray.length;
    } catch (error) {
      console.error('❌ Failed to get average play duration:', error);
      return 0;
    }
  }

  /**
   * Clear all analytics data
   */
  async clearAllAnalytics() {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const analyticsKeys = allKeys.filter(key => 
        key.startsWith(this.PLAY_COUNT_PREFIX) ||
        key.startsWith(this.LAST_PLAY_PREFIX) ||
        key.startsWith('duration_') ||
        key === this.RECENT_PLAYS_KEY
      );

      await AsyncStorage.multiRemove(analyticsKeys);
      console.log('✅ Cleared all analytics data');
    } catch (error) {
      console.error('❌ Failed to clear analytics data:', error);
    }
  }

  /**
   * Get analytics summary
   * @returns {Promise<Object>} - Analytics summary
   */
  async getAnalyticsSummary() {
    try {
      const mostPlayed = await this.getMostPlayed(5);
      const recentPlays = await this.getRecentPlays(10);
      const allKeys = await AsyncStorage.getAllKeys();
      const playCountKeys = allKeys.filter(key => key.startsWith(this.PLAY_COUNT_PREFIX));
      
      const totalPlays = await Promise.all(
        playCountKeys.map(key => this.getPlayCount(key.replace(this.PLAY_COUNT_PREFIX, '')))
      );
      
      const totalPlayCount = totalPlays.reduce((sum, count) => sum + count, 0);

      return {
        totalPlays: totalPlayCount,
        uniqueHymnsPlayed: playCountKeys.length,
        mostPlayed,
        recentPlays,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to get analytics summary:', error);
      return {
        totalPlays: 0,
        uniqueHymnsPlayed: 0,
        mostPlayed: [],
        recentPlays: [],
        lastUpdated: new Date().toISOString()
      };
    }
  }
}

export default new LocalAnalyticsService();
