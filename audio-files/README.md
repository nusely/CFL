# 🎵 CFL Hymnal Audio Files

## 📁 Audio File Naming Convention

Format: `{COLLECTION}_{NUMBER}_{TITLE}.mp3`

### Examples:
- `LIS_001_God_Is_Here.mp3`
- `LIS_002_O_Worship_The_Lord.mp3`
- `LIS_003_Hallelujah_For_The_Cross.mp3`
- `TAB_001_Mele_Dzifomo.mp3`

## 🚀 Local Development Server

To start the local audio server:

```bash
# Navigate to audio-files directory
cd audio-files

# Start HTTP server on port 3000
python -m http.server 3000
# OR
npx serve . -p 3000
```

## 📊 Test Audio Files Needed

For development, we need at least 5-10 test MP3 files:

1. **LIS_001_God_Is_Here.mp3** - Hymn #1
2. **LIS_002_O_Worship_The_Lord.mp3** - Hymn #2  
3. **LIS_003_Hallelujah_For_The_Cross.mp3** - Hymn #3
4. **LIS_007_The_Song_Of_Moses_And_The_Lamb.mp3** - Hymn #7
5. **LIS_010_Hallelujah_Chorus.mp3** - Hymn #10

## 🔧 Audio File Requirements

- **Format**: MP3
- **Bitrate**: 128-192 kbps
- **Duration**: 2-5 minutes
- **Size**: 1-3 MB per file
- **Quality**: Clear, no background noise

## 🌐 Testing Audio URLs

Once server is running, test URLs:
- http://localhost:3000/LIS_001_God_Is_Here.mp3
- http://localhost:3000/LIS_002_O_Worship_The_Lord.mp3

## 📱 App Integration

The app will automatically generate these URLs based on hymn metadata in the AudioManagementService.

