#!/usr/bin/env node

/**
 * Cloudflare R2 Audio Upload Script
 * 
 * This script uploads audio files to Cloudflare R2 bucket for the CFL Hymnal app.
 * 
 * Prerequisites:
 * 1. Cloudflare account with R2 enabled
 * 2. R2 bucket created and configured for public access
 * 3. API token with R2 permissions
 * 4. Wrangler CLI installed: npm install -g wrangler
 * 
 * Usage:
 * node scripts/upload-to-cloudflare-r2.js --bucket=your-bucket-name --audio-dir=./audio-files
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const CONFIG = {
  // Replace with your actual values
  BUCKET_NAME: process.env.CLOUDFLARE_R2_BUCKET || 'cfl-hymnal-audio',
  ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID || 'YOUR_ACCOUNT_ID',
  API_TOKEN: process.env.CLOUDFLARE_API_TOKEN || 'YOUR_API_TOKEN',
  
  // Audio file directory
  AUDIO_DIR: './audio-files',
  
  // Supported audio formats
  SUPPORTED_FORMATS: ['.mp3', '.m4a', '.wav', '.aac'],
  
  // File naming pattern
  NAMING_PATTERN: '{collection}_{number}_{title}.{ext}'
};

class CloudflareR2Uploader {
  constructor() {
    this.uploadedFiles = [];
    this.failedUploads = [];
    this.stats = {
      total: 0,
      uploaded: 0,
      failed: 0,
      skipped: 0
    };
  }

  /**
   * Validate configuration
   */
  validateConfig() {
    console.log('🔍 Validating configuration...');
    
    if (!CONFIG.ACCOUNT_ID || CONFIG.ACCOUNT_ID === 'YOUR_ACCOUNT_ID') {
      throw new Error('❌ Please set CLOUDFLARE_ACCOUNT_ID environment variable or update CONFIG');
    }
    
    if (!CONFIG.API_TOKEN || CONFIG.API_TOKEN === 'YOUR_API_TOKEN') {
      throw new Error('❌ Please set CLOUDFLARE_API_TOKEN environment variable or update CONFIG');
    }
    
    if (!fs.existsSync(CONFIG.AUDIO_DIR)) {
      throw new Error(`❌ Audio directory not found: ${CONFIG.AUDIO_DIR}`);
    }
    
    console.log('✅ Configuration validated');
  }

  /**
   * Check if Wrangler CLI is installed
   */
  checkWrangler() {
    try {
      execSync('wrangler --version', { stdio: 'pipe' });
      console.log('✅ Wrangler CLI is installed');
    } catch (error) {
      throw new Error('❌ Wrangler CLI not found. Install with: npm install -g wrangler');
    }
  }

  /**
   * Authenticate with Cloudflare
   */
  authenticate() {
    console.log('🔐 Authenticating with Cloudflare...');
    
    try {
      // Set environment variables for Wrangler
      process.env.CLOUDFLARE_API_TOKEN = CONFIG.API_TOKEN;
      process.env.CLOUDFLARE_ACCOUNT_ID = CONFIG.ACCOUNT_ID;
      
      // Test authentication
      execSync(`wrangler whoami`, { stdio: 'pipe' });
      console.log('✅ Successfully authenticated with Cloudflare');
    } catch (error) {
      throw new Error('❌ Failed to authenticate with Cloudflare. Check your API token.');
    }
  }

  /**
   * Get all audio files from directory
   */
  getAudioFiles() {
    console.log(`📁 Scanning directory: ${CONFIG.AUDIO_DIR}`);
    
    const files = fs.readdirSync(CONFIG.AUDIO_DIR);
    const audioFiles = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return CONFIG.SUPPORTED_FORMATS.includes(ext);
    });
    
    console.log(`📊 Found ${audioFiles.length} audio files`);
    return audioFiles;
  }

  /**
   * Parse hymn information from filename
   */
  parseHymnFromFilename(filename) {
    // Expected format: LIS_001_God_Is_Here.mp3 or TAB_031_Xexeame_Nuwo_Keng_Dzo.mp3
    const match = filename.match(/^(LIS|TAB)_(\d+)_(.+)\.(.+)$/i);
    
    if (!match) {
      console.warn(`⚠️  Skipping file with unexpected format: ${filename}`);
      return null;
    }
    
    const [, collection, number, title, extension] = match;
    
    return {
      collection: collection.toUpperCase(),
      number: parseInt(number),
      title: title.replace(/_/g, ' ').toUpperCase(),
      extension: extension.toLowerCase(),
      originalFilename: filename
    };
  }

  /**
   * Upload file to R2 bucket
   */
  async uploadFile(localPath, remotePath) {
    try {
      console.log(`⬆️  Uploading: ${path.basename(localPath)} → ${remotePath}`);
      
      const command = `wrangler r2 object put ${CONFIG.BUCKET_NAME}/${remotePath} --file="${localPath}" --content-type="audio/mpeg"`;
      
      execSync(command, { stdio: 'pipe' });
      
      console.log(`✅ Uploaded successfully: ${remotePath}`);
      return { success: true, remotePath };
      
    } catch (error) {
      console.error(`❌ Failed to upload ${localPath}:`, error.message);
      return { success: false, error: error.message, localPath };
    }
  }

  /**
   * Upload all audio files
   */
  async uploadAllFiles() {
    console.log('🚀 Starting upload process...');
    
    const audioFiles = this.getAudioFiles();
    this.stats.total = audioFiles.length;
    
    for (const filename of audioFiles) {
      const hymnInfo = this.parseHymnFromFilename(filename);
      
      if (!hymnInfo) {
        this.stats.skipped++;
        continue;
      }
      
      const localPath = path.join(CONFIG.AUDIO_DIR, filename);
      const remotePath = filename; // Use original filename for now
      
      const result = await this.uploadFile(localPath, remotePath);
      
      if (result.success) {
        this.stats.uploaded++;
        this.uploadedFiles.push({
          hymn: hymnInfo,
          remotePath: result.remotePath,
          localPath
        });
      } else {
        this.stats.failed++;
        this.failedUploads.push({
          hymn: hymnInfo,
          error: result.error,
          localPath
        });
      }
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  /**
   * Generate upload report
   */
  generateReport() {
    console.log('\n📊 Upload Report');
    console.log('================');
    console.log(`Total files: ${this.stats.total}`);
    console.log(`✅ Uploaded: ${this.stats.uploaded}`);
    console.log(`❌ Failed: ${this.stats.failed}`);
    console.log(`⚠️  Skipped: ${this.stats.skipped}`);
    
    if (this.uploadedFiles.length > 0) {
      console.log('\n✅ Successfully uploaded:');
      this.uploadedFiles.forEach(file => {
        console.log(`  - ${file.hymn.collection} #${file.hymn.number}: ${file.hymn.title}`);
      });
    }
    
    if (this.failedUploads.length > 0) {
      console.log('\n❌ Failed uploads:');
      this.failedUploads.forEach(file => {
        console.log(`  - ${file.hymn.collection} #${file.hymn.number}: ${file.error}`);
      });
    }
    
    // Generate URLs for uploaded files
    if (this.uploadedFiles.length > 0) {
      console.log('\n🌐 Public URLs:');
      this.uploadedFiles.forEach(file => {
        const publicUrl = `https://pub-${CONFIG.ACCOUNT_ID}.r2.dev/${file.remotePath}`;
        console.log(`  ${file.hymn.collection} #${file.hymn.number}: ${publicUrl}`);
      });
    }
  }

  /**
   * Main upload process
   */
  async run() {
    try {
      console.log('🎵 CFL Hymnal - Cloudflare R2 Audio Uploader');
      console.log('=============================================\n');
      
      this.validateConfig();
      this.checkWrangler();
      this.authenticate();
      await this.uploadAllFiles();
      this.generateReport();
      
      console.log('\n🎉 Upload process completed!');
      
      if (this.stats.failed > 0) {
        process.exit(1);
      }
      
    } catch (error) {
      console.error('\n💥 Upload failed:', error.message);
      process.exit(1);
    }
  }
}

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  
  args.forEach(arg => {
    if (arg.startsWith('--bucket=')) {
      CONFIG.BUCKET_NAME = arg.split('=')[1];
    } else if (arg.startsWith('--audio-dir=')) {
      CONFIG.AUDIO_DIR = arg.split('=')[1];
    }
  });
}

// Run the uploader
if (require.main === module) {
  parseArgs();
  const uploader = new CloudflareR2Uploader();
  uploader.run();
}

module.exports = CloudflareR2Uploader;
