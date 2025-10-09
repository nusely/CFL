import AsyncStorage from '@react-native-async-storage/async-storage';

// Audio hosting configuration
const AUDIO_CONFIG = {
  // For development - local server (replace with your computer's IP)
  LOCAL_SERVER: 'http://192.168.1.100:3000', // Replace with your actual IP
  
  // For production - Cloudflare R2 + CDN
  CLOUDFLARE_CDN: 'https://audio.cflhymnal.com', // Custom domain for R2 bucket
  CLOUDFLARE_R2_PUBLIC: 'https://pub-7e0a7d17da574b2ca0aba613f88a675b.r2.dev', // Fallback R2 public URL
  
  // Legacy AWS S3 + CloudFront (deprecated - use Cloudflare R2 instead)
  AWS_CLOUDFRONT: 'https://YOUR_CLOUDFRONT_DOMAIN.cloudfront.net',
  
  // Firebase Storage (alternative)
  FIREBASE_STORAGE: 'https://firebasestorage.googleapis.com/v0/b/your-project.appspot.com/o/audio',
  
  // Current environment
  ENVIRONMENT: 'cloudflare', // 'development' | 'production' | 'cloudflare' | 'cloudflare-r2'
};

class AudioManagementService {
  constructor() {
    this.baseUrl = this.getBaseUrl();
    this.cache = new Map();
  }

  getBaseUrl() {
    switch (AUDIO_CONFIG.ENVIRONMENT) {
      case 'cloudflare':
        return AUDIO_CONFIG.CLOUDFLARE_CDN;
      case 'cloudflare-r2':
        return AUDIO_CONFIG.CLOUDFLARE_R2_PUBLIC;
      case 'production':
        return AUDIO_CONFIG.AWS_CLOUDFRONT;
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

    // Check if audioUrl is already a full URL (from database)
    if (hymn.audioUrl && (hymn.audioUrl.startsWith('http://') || hymn.audioUrl.startsWith('https://'))) {
      console.log('🎵 Using existing audioUrl (full URL):', hymn.audioUrl);
      return hymn.audioUrl;
    }

    // Check if audioFile is already a full URL
    if (hymn.audioFile && (hymn.audioFile.startsWith('http://') || hymn.audioFile.startsWith('https://'))) {
      console.log('🎵 Using existing audioFile (full URL):', hymn.audioFile);
      return hymn.audioFile;
    }

    // Generate audio filename based on hymn
    const audioFileName = this.generateAudioFileName(hymn);
    const fullUrl = `${this.baseUrl}/${audioFileName}`;
    
    console.log('🎵 Audio URL generation:', {
      hymnId: hymn.id,
      hymnTitle: hymn.title,
      audioFile: hymn.audioFile,
      audioUrl: hymn.audioUrl,
      generatedFileName: audioFileName,
      baseUrl: this.baseUrl,
      fullUrl: fullUrl
    });
    
    return fullUrl;
  }

  /**
   * Generate audio filename for a hymn
   * @param {Object} hymn - Hymn object
   * @returns {string} Audio filename
   */
  generateAudioFileName(hymn) {
    // Use audioFile field if available, otherwise generate from hymn data
    if (hymn.audioFile && hymn.audioFile.trim()) {
      console.log('🎵 Using existing audioFile:', hymn.audioFile);
      return hymn.audioFile;
    }
    
    // Fallback: Format: {collection}_{number}_{title}.mp3
    const collection = hymn.collection || 'LIS';
    const number = hymn.number || '001';
    const title = this.sanitizeFileName(hymn.title);
    const generatedName = `${collection}_${number.padStart(3, '0')}_${title}.mp3`;
    console.log('🎵 Generated audioFile:', generatedName);
    return generatedName;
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
   * Upload audio file to Cloudflare R2 (for admin use)
   * @param {Object} hymn - Hymn object
   * @param {string} audioFilePath - Local audio file path
   * @param {Object} credentials - Cloudflare R2 credentials
   * @returns {Promise<boolean>} Upload success
   */
  async uploadAudioFile(hymn, audioFilePath, credentials = null) {
    try {
      if (AUDIO_CONFIG.ENVIRONMENT === 'cloudflare' || AUDIO_CONFIG.ENVIRONMENT === 'cloudflare-r2') {
        return await this.uploadToCloudflareR2(hymn, audioFilePath, credentials);
      }
      
      // Fallback for other environments
      console.log(`Would upload audio for hymn ${hymn.id} from ${audioFilePath}`);
      return true;
    } catch (error) {
      console.error('Failed to upload audio file:', error);
      return false;
    }
  }

  /**
   * Upload audio file to Cloudflare R2
   * @param {Object} hymn - Hymn object
   * @param {string} audioFilePath - Local audio file path
   * @param {Object} credentials - Cloudflare R2 credentials
   * @returns {Promise<boolean>} Upload success
   */
  async uploadToCloudflareR2(hymn, audioFilePath, credentials) {
    try {
      // This would use Cloudflare R2 API
      // You'll need to implement the actual upload logic
      const fileName = this.generateAudioFileName(hymn);
      
      console.log(`Uploading to Cloudflare R2: ${fileName}`);
      console.log(`Source: ${audioFilePath}`);
      console.log(`Hymn: ${hymn.collection} #${hymn.number} - ${hymn.title}`);
      
      // TODO: Implement actual Cloudflare R2 upload
      // This would use the @cloudflare/workers-types and R2 API
      
      return true;
    } catch (error) {
      console.error('Failed to upload to Cloudflare R2:', error);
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
      cloudflare: {
        name: 'Cloudflare R2 + CDN',
        setup: 'Create R2 bucket + configure custom domain with Cloudflare CDN',
        cost: '~$0.015/GB storage + FREE egress (up to 10M requests/month)',
        pros: ['FREE egress bandwidth', 'Global CDN included', 'Cost-effective', 'Fast performance', 'No vendor lock-in'],
        cons: ['Newer service', 'Requires Cloudflare account']
      },
      production: {
        name: 'AWS S3 + CloudFront CDN (Deprecated)',
        setup: 'Create S3 bucket + CloudFront distribution',
        cost: '~$0.023/GB storage + $0.085/GB transfer',
        pros: ['Scalable', 'Global CDN', 'Reliable', 'Mature service'],
        cons: ['Requires AWS setup', 'Higher egress costs', 'Monthly costs', 'Deprecated - use Cloudflare R2 instead']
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

  /**
   * Get Cloudflare R2 setup instructions
   * @returns {Object} Setup instructions
   */
  getCloudflareSetupInstructions() {
    return {
      steps: [
        {
          step: 1,
          title: 'Create Cloudflare Account',
          description: 'Sign up at cloudflare.com if you don\'t have an account'
        },
        {
          step: 2,
          title: 'Create R2 Bucket',
          description: 'Go to R2 Object Storage → Create bucket → Name it "cfl-hymnal-audio"'
        },
        {
          step: 3,
          title: 'Configure Public Access',
          description: 'Set bucket to public access and configure CORS for your app domain'
        },
        {
          step: 4,
          title: 'Set up Custom Domain (Optional)',
          description: 'Configure a custom domain like "audio.yourdomain.com" for better branding'
        },
        {
          step: 5,
          title: 'Get API Credentials',
          description: 'Generate API token with R2 permissions for uploads'
        },
        {
          step: 6,
          title: 'Update App Configuration',
          description: 'Update AUDIO_CONFIG with your R2 bucket URL and set ENVIRONMENT to "cloudflare"'
        }
      ],
      benefits: [
        'FREE egress bandwidth (no data transfer costs)',
        'Global CDN included with Cloudflare',
        'Lower storage costs than traditional cloud storage',
        'Fast performance worldwide',
        'Simple setup and management'
      ],
      estimatedCosts: {
        storage: '$0.015 per GB per month',
        requests: 'FREE up to 10 million requests/month',
        egress: 'FREE (unlimited)',
        cdn: 'FREE with Cloudflare'
      }
    };
  }
}

export default new AudioManagementService();
