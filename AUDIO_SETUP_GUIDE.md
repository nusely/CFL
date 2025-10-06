# 🎵 CFL Hymnal Audio Setup Guide

## 📁 Audio Hosting Options

### 1. **Local Development Setup** (Recommended for now)

#### Quick Start:
```bash
# Create audio directory
mkdir audio-files
cd audio-files

# Create a simple HTTP server
python -m http.server 3000
# OR
npx serve . -p 3000
```

#### File Structure:
```
audio-files/
├── LIS_001_God_Is_Here.mp3
├── LIS_002_O_Worship_The_Lord.mp3
├── LIS_003_Hallelujah_For_The_Cross.mp3
├── TAB_001_Mele_Dzifomo.mp3
└── ...
```

#### Audio File Naming Convention:
- **Format**: `{COLLECTION}_{NUMBER}_{TITLE}.mp3`
- **Examples**:
  - `LIS_001_God_Is_Here.mp3`
  - `LIS_002_O_Worship_The_Lord.mp3`
  - `TAB_001_Mele_Dzifomo.mp3`

### 2. **Production Hosting Options**

#### Option A: Cloudflare R2 + CDN (Recommended)
**Cost**: ~$0.015/GB storage + FREE egress bandwidth
**Benefits**: 
- FREE data transfer (no egress costs!)
- Global CDN included
- Lower storage costs than AWS
- Simple setup

**Setup**: See `cloudflare-r2-setup.md` for detailed instructions
1. Create Cloudflare R2 bucket
2. Upload audio files using provided script
3. Configure custom domain (optional)
4. Update `AudioManagementService.js` with R2 URL

#### Option B: Firebase Storage
**Cost**: ~$0.026/GB storage + $0.12/GB transfer
**Setup**:
1. Create Firebase project
2. Enable Storage
3. Upload audio files
4. Update `AudioManagementService.js` with Firebase URL

#### Option C: Other CDN Services
- **Cloudinary**: Image/video hosting with audio support
- **Bunny CDN**: Cost-effective CDN
- **DigitalOcean Spaces**: S3-compatible storage
- **AWS S3 + CloudFront**: Traditional option (deprecated for this project)

## 🔧 Implementation Steps

### Step 1: Set Up Local Audio Server
```bash
# In your project root
mkdir audio-files
cd audio-files

# Add some test audio files
# (You'll need to add actual MP3 files here)

# Start local server
python -m http.server 3000
```

### Step 2: Update AudioManagementService
The service is already configured for local development. To switch to production:

```javascript
// In AudioManagementService.js
const AUDIO_CONFIG = {
  ENVIRONMENT: 'production', // Change from 'development'
  PRODUCTION_CDN: 'https://your-cdn-url.com/audio',
};
```

### Step 3: Test Audio Playback
1. Add some MP3 files to the `audio-files` directory
2. Name them according to the convention
3. Start the local server
4. Test in the app

## 📊 Audio File Requirements

### Recommended Specifications:
- **Format**: MP3
- **Bitrate**: 128-192 kbps
- **Sample Rate**: 44.1 kHz
- **Channels**: Stereo
- **Duration**: 2-5 minutes per hymn

### File Size Estimates:
- **128 kbps**: ~1-2 MB per hymn
- **192 kbps**: ~1.5-3 MB per hymn
- **Total for 150 hymns**: ~150-450 MB

## 🚀 Next Steps

1. **Immediate**: Set up local audio server with test files
2. **Short-term**: Upload actual hymn audio files
3. **Long-term**: Move to production CDN (AWS S3 + CloudFront)

## 🔍 Testing Audio URLs

You can test if audio files exist by visiting:
```
http://localhost:3000/LIS_001_God_Is_Here.mp3
```

The app will automatically generate these URLs based on hymn metadata.

## 📱 App Integration

The `SpotifyAudioHymnsScreen` now:
- ✅ Shows only recent audio hymns by default
- ✅ Displays helpful empty states
- ✅ Uses `AudioManagementService` for URL generation
- ✅ Supports local development and production hosting

## 🎯 Current Status

- ✅ Audio management service created
- ✅ SpotifyAudioHymnsScreen updated
- ✅ Empty state messages improved
- ✅ Local development setup ready
- ⏳ Need to add actual audio files
- ⏳ Need to test audio playback

