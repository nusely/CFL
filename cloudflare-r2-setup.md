# Cloudflare R2 + CDN Setup Guide

This guide will help you set up Cloudflare R2 for hosting audio files for the CFL Hymnal app.

## 🎯 Benefits of Cloudflare R2

- **FREE egress bandwidth** (no data transfer costs)
- **Global CDN included** with Cloudflare
- **Lower storage costs** than AWS S3 ($0.015/GB vs $0.023/GB)
- **Fast performance** worldwide
- **Simple setup** and management

## 📋 Prerequisites

1. Cloudflare account (free tier works)
2. Domain name (optional, but recommended)
3. Audio files ready for upload

## 🚀 Setup Steps

### Step 1: Create Cloudflare Account
1. Go to [cloudflare.com](https://cloudflare.com)
2. Sign up for a free account
3. Verify your email address

### Step 2: Enable R2 Object Storage
1. Log into Cloudflare dashboard
2. Navigate to **R2 Object Storage**
3. Click **Get started** if prompted
4. Accept terms and enable R2

### Step 3: Create R2 Bucket
1. In R2 Object Storage, click **Create bucket**
2. Name your bucket: `cfl-hymnal-audio`
3. Choose a location close to your users
4. Click **Create bucket**

### Step 4: Configure Bucket for Public Access
1. Go to your bucket settings
2. Navigate to **Settings** tab
3. Enable **Public access**
4. Configure CORS policy:
```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

### Step 5: Get Your R2 Public URL (No Custom Domain Needed!)
1. In your R2 bucket, go to **Settings** → **Public access**
2. Your public URL will be: `https://pub-YOUR_ACCOUNT_ID.r2.dev`
3. This URL provides:
   - ✅ FREE SSL certificate
   - ✅ Global CDN included
   - ✅ No DNS changes needed
   - ✅ Your main website stays untouched

**Example URL**: `https://pub-abc123def456.r2.dev`

### Step 6: Get API Credentials
1. Go to **My Profile** → **API Tokens**
2. Click **Create Token**
3. Use **Custom token** template
4. Configure permissions:
   - **Account**: `Cloudflare R2:Edit`
   - **Zone Resources**: Include all zones (if using custom domain)
5. Copy the generated token

### Step 7: Install Wrangler CLI
```bash
npm install -g wrangler
```

### Step 8: Configure Environment Variables
Create a `.env` file in your project root:
```env
CLOUDFLARE_ACCOUNT_ID=your_account_id_here
CLOUDFLARE_API_TOKEN=your_api_token_here
CLOUDFLARE_R2_BUCKET=cfl-hymnal-audio
```

## 📁 Audio File Organization

Organize your audio files with this naming convention:
```
audio-files/
├── LIS_001_God_Is_Here.mp3
├── LIS_002_O_Worship_The_Lord.mp3
├── TAB_001_Mafo_Nu_Nko_Xoasi_La_Nu.mp3
├── TAB_002_Lolo_Si_Wu_Lolo_Buwo.mp3
└── ...
```

**Naming Pattern**: `{COLLECTION}_{NUMBER}_{TITLE}.mp3`

## 🚀 Upload Audio Files

### Method 1: Using the Upload Script
```bash
# Make the script executable
chmod +x scripts/upload-to-cloudflare-r2.js

# Run the upload script
node scripts/upload-to-cloudflare-r2.js --bucket=cfl-hymnal-audio --audio-dir=./audio-files
```

### Method 2: Using Wrangler CLI Directly
```bash
# Upload a single file
wrangler r2 object put cfl-hymnal-audio/LIS_001_God_Is_Here.mp3 --file="./audio-files/LIS_001_God_Is_Here.mp3" --content-type="audio/mpeg"

# Upload all files in a directory
for file in ./audio-files/*.mp3; do
  filename=$(basename "$file")
  wrangler r2 object put cfl-hymnal-audio/"$filename" --file="$file" --content-type="audio/mpeg"
done
```

### Method 3: Using Cloudflare Dashboard
1. Go to your R2 bucket
2. Click **Upload**
3. Select your audio files
4. Wait for upload to complete

## 🔧 Update App Configuration

Update `src/services/AudioManagementService.js`:

```javascript
const AUDIO_CONFIG = {
  // Replace with your actual R2 public URL
  CLOUDFLARE_CDN: 'https://pub-YOUR_ACCOUNT_ID.r2.dev', // Your R2 public URL
  CLOUDFLARE_R2_PUBLIC: 'https://pub-YOUR_ACCOUNT_ID.r2.dev', // Same URL
  
  // Set environment to cloudflare
  ENVIRONMENT: 'cloudflare',
};
```

## 🧪 Test Your Setup

1. Upload a test audio file
2. Check if it's accessible via public URL
3. Test in your app by setting `hasAudio: true` for a hymn
4. Verify audio plays correctly

## 💰 Cost Estimation

For a typical hymn app with 200 audio files (~50MB each = 10GB total):

- **Storage**: 10GB × $0.015 = $0.15/month
- **Requests**: FREE up to 10M requests/month
- **Egress**: FREE (unlimited)
- **CDN**: FREE with Cloudflare

**Total**: ~$0.15/month (vs ~$2.30/month with AWS S3)

## 🔍 Troubleshooting

### Common Issues:

1. **403 Forbidden**: Check bucket public access settings
2. **CORS errors**: Verify CORS policy configuration
3. **Upload fails**: Check API token permissions
4. **SSL errors**: Wait for SSL certificate to be issued

### Useful Commands:

```bash
# Check authentication
wrangler whoami

# List bucket contents
wrangler r2 object list cfl-hymnal-audio

# Delete a file
wrangler r2 object delete cfl-hymnal-audio/filename.mp3

# Get file info
wrangler r2 object get cfl-hymnal-audio/filename.mp3
```

## 📞 Support

- [Cloudflare R2 Documentation](https://developers.cloudflare.com/r2/)
- [Wrangler CLI Documentation](https://developers.cloudflare.com/workers/wrangler/)
- [Cloudflare Community](https://community.cloudflare.com/)

## 🎉 Next Steps

1. Upload your audio files
2. Update app configuration
3. Test audio playback
4. Deploy your app
5. Monitor usage and costs

Happy hosting! 🎵
