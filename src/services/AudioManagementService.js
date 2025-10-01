import AsyncStorage from '@react-native-async-storage/async-storage';

// Audio hosting configuration
const AUDIO_CONFIG = {
  // For development - local server (replace with your computer's IP)
  LOCAL_SERVER: 'http://192.168.1.100:3000', // Replace with your actual IP
  
  // For production - AWS S3 + CloudFront
  PRODUCTION_CDN: 'https://d1234567890.cloudfront.net/audio',
  
  // Firebase Storage (alternative)
  FIREBASE_STORAGE: 'https://firebasestorage.googleapis.com/v0/b/your-project.appspot.com/o/audio',
  
  // Current environment
  ENVIRONMENT: 'development', // 'development' | 'production'
};

class AudioManagementService {
  constructor() {
    this.baseUrl = this.getBaseUrl();
    this.cache = new Map();
  }

  getBaseUrl() {
    switch (AUDIO_CONFIG.ENVIRONMENT) {
      case 'production':
        return AUDIO_CONFIG.PRODUCTION_CDN;
      case 'firebase':
        return AUDIO_CONFIG.FIREBASE_STORAGE;
      default:
        return AUDIO_CONFIG.LOCAL_SERVER;
    }
  }

  /**
   * Get audio URL for a hymn
   * @param {Object} hymn - Hymn object
   * @returns {string} Audio URL
   */
  getAudioUrl(hymn) {
    if (!hymn || !hymn.id) {
      throw new Error('Invalid hymn object');
    }

    // Generate audio filename based on hymn
    const audioFileName = this.generateAudioFileName(hymn);
    return `${this.baseUrl}/${audioFileName}`;
  }

  /**
   * Generate audio filename for a hymn
   * @param {Object} hymn - Hymn object
   * @returns {string} Audio filename
   */
  generateAudioFileName(hymn) {
    // Format: {collection}_{number}_{title}.mp3
    const collection = hymn.collection || 'LIS';
    const number = hymn.number || '001';
    const title = this.sanitizeFileName(hymn.title);
    return `${collection}_${number.padStart(3, '0')}_${title}.mp3`;
  }

  /**
   * Sanitize filename by removing special characters
   * @param {string} title - Hymn title
   * @returns {string} Sanitized filename
   */
  sanitizeFileName(title) {
    return title
      .replace(/[^a-zA-Z0-9\s]/g, '') // Remove special characters
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .toLowerCase()
      .substring(0, 30); // Limit length
  }

  /**
   * Check if audio file exists (for development)
   * @param {string} audioUrl - Audio URL
   * @returns {Promise<boolean>} Whether audio exists
   */
  async checkAudioExists(audioUrl) {
    try {
      const response = await fetch(audioUrl, { method: 'HEAD' });
      return response.ok;
    } catch (error) {
      console.log('Audio file not found:', audioUrl);
      return false;
    }
  }

  /**
   * Get audio metadata (duration, size, etc.)
   * @param {string} audioUrl - Audio URL
   * @returns {Promise<Object>} Audio metadata
   */
  async getAudioMetadata(audioUrl) {
    try {
      const response = await fetch(audioUrl, { method: 'HEAD' });
      if (response.ok) {
        return {
          size: response.headers.get('content-length'),
          type: response.headers.get('content-type'),
          lastModified: response.headers.get('last-modified'),
          exists: true
        };
      }
    } catch (error) {
      console.log('Failed to get audio metadata:', error);
    }
    
    return { exists: false };
  }

  /**
   * Get recent audio hymns (hymns that have been played recently)
   * @param {number} limit - Maximum number of hymns to return
   * @returns {Promise<Array>} Recent audio hymns
   */
  async getRecentAudioHymns(limit = 20) {
    try {
      const recentPlays = await AsyncStorage.getItem('recent_plays');
      if (!recentPlays) return [];
      
      const recentIds = JSON.parse(recentPlays).slice(0, limit);
      return recentIds;
    } catch (error) {
      console.error('Failed to get recent audio hymns:', error);
      return [];
    }
  }

  /**
   * Get most played audio hymns
   * @param {number} limit - Maximum number of hymns to return
   * @returns {Promise<Array>} Most played hymns with play counts
   */
  async getMostPlayedAudioHymns(limit = 10) {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const playCountKeys = keys.filter(key => key.startsWith('hymn_play_count_'));
      
      const playCounts = await AsyncStorage.multiGet(playCountKeys);
      
      return playCounts
        .map(([key, value]) => ({
          hymnId: parseInt(key.replace('hymn_play_count_', ''), 10),
          playCount: parseInt(value, 10)
        }))
        .sort((a, b) => b.playCount - a.playCount)
        .slice(0, limit);
    } catch (error) {
      console.error('Failed to get most played audio hymns:', error);
      return [];
    }
  }

  /**
   * Upload audio file (for admin use)
   * @param {Object} hymn - Hymn object
   * @param {string} audioFilePath - Local audio file path
   * @returns {Promise<boolean>} Upload success
   */
  async uploadAudioFile(hymn, audioFilePath) {
    try {
      // This would integrate with your chosen hosting service
      // For now, just return success
      console.log(`Would upload audio for hymn ${hymn.id} from ${audioFilePath}`);
      return true;
    } catch (error) {
      console.error('Failed to upload audio file:', error);
      return false;
    }
  }

  /**
   * Get audio hosting recommendations
   * @returns {Object} Hosting recommendations
   */
  getHostingRecommendations() {
    return {
      development: {
        name: 'Local Development Server',
        setup: 'Run a local HTTP server serving audio files',
        cost: 'Free',
        pros: ['Free', 'Easy setup', 'No external dependencies'],
        cons: ['Not scalable', 'Requires local server', 'No global access']
      },
      production: {
        name: 'AWS S3 + CloudFront CDN',
        setup: 'Create S3 bucket + CloudFront distribution',
        cost: '~$0.023/GB storage + $0.085/GB transfer',
        pros: ['Scalable', 'Global CDN', 'Reliable', 'Cost-effective'],
        cons: ['Requires AWS setup', 'Monthly costs']
      },
      firebase: {
        name: 'Firebase Storage',
        setup: 'Create Firebase project + storage bucket',
        cost: '~$0.026/GB storage + $0.12/GB transfer',
        pros: ['Easy integration', 'Good for mobile', 'Real-time updates'],
        cons: ['Higher transfer costs', 'Google dependency']
      }
    };
  }
}

export default new AudioManagementService();
