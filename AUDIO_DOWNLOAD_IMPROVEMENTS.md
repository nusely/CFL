# Audio Download Improvements

## Overview
Fixed and enhanced the audio download functionality to work properly and provide a consistent user experience across the app.

## Issues Fixed

### 1. ✅ **Download Button Not Working**
**Problem**: Audio could play but download said "not available"

**Root Cause**: 
- The `downloadAudio` function only checked for `hymn.audioFile`
- However, the app uses multiple audio URL fields: `audioUrl`, `audioFile`, `audio_url`
- The play function correctly checked all three, but download didn't

**Solution**:
```javascript
// Before
if (!hymn.audioFile) {
  throw new Error('No audio file available');
}

// After
const audioUrl = hymn.audioUrl || hymn.audioFile || hymn.audio_url;
if (!audioUrl) {
  throw new Error('No audio file available');
}
```

### 2. ✅ **UI Consistency - Download Button**
**Problem**: Download button only appeared for hymns with audio, causing layout inconsistency

**Solution**: Download button now always shows but is disabled (grayed out) for hymns without audio
```javascript
// Always show download button
<TouchableOpacity
  style={[
    styles.actionButton,
    (!hymn.hasAudio && audioFiles.length === 0) && styles.actionButtonDisabled
  ]}
  disabled={isDownloading || (!hymn.hasAudio && audioFiles.length === 0)}
>
  <MaterialIcons
    name={isAudioDownloaded(hymn.id) ? 'check-circle' : 'download'}
    color={
      isAudioDownloaded(hymn.id) 
        ? '#4CAF50' 
        : (!hymn.hasAudio && audioFiles.length === 0)
          ? theme.colors.border // Inactive/disabled color
          : theme.colors.textSecondary
    }
  />
</TouchableOpacity>
```

### 3. ✅ **Downloaded Audio Showing in Downloads Tab**
**Problem**: Downloaded audio wasn't showing up properly in the Downloads tab

**Root Cause**:
- Download data was stored as just a string URI
- No hymn metadata was preserved
- Downloads tab couldn't display hymn information

**Solution**: Enhanced download storage structure
```javascript
// Before
downloadedAudios[hymn.id] = downloadResult.uri;

// After
downloadedAudios[hymn.id] = {
  uri: downloadResult.uri,
  hymn: {
    id: hymn.id,
    title: hymn.title,
    number: hymn.number,
    collection: hymn.collection,
    hasAudio: true,
    audioUrl: audioUrl,
    audioFile: audioUrl,
  },
  downloadedAt: new Date().toISOString(),
};
```

### 4. ✅ **"Downloaded" → "Downloads" Naming**
**Changed**: All instances of "Downloaded" to "Downloads" for consistency

**Files Updated**:
- `SpotifyAudioHymnsScreen.js`: Tab label, header, empty state, count display
- `HymnDetailScreen.js`: Alert messages and navigation references

**Changes**:
- Tab label: "Downloaded" → "Downloads"
- Header: "Downloaded Hymns" → "Downloads"
- Empty state: "No Downloaded Hymns" → "No Downloads"
- Count display: "X downloaded" → "X downloads"
- Alert messages: "Audio Hymns > Downloaded tab" → "Audio Hymns > Downloads tab"

## New Features

### 1. **getDownloadedHymns() Function**
Added new function in `EnhancedAudioContext` to retrieve all downloaded hymns with their metadata:

```javascript
const getDownloadedHymns = () => {
  return Object.keys(downloadedAudios).map(hymnId => {
    const downloadData = downloadedAudios[hymnId];
    if (typeof downloadData === 'object' && downloadData.hymn) {
      return downloadData.hymn;
    }
    // Backward compatibility for old format
    return {
      id: hymnId,
      hasAudio: true,
    };
  }).filter(hymn => hymn !== null);
};
```

### 2. **Backward Compatibility**
All functions now handle both old (string URI) and new (object with metadata) download data formats:

```javascript
// Handle both formats
const downloadData = downloadedAudios[hymnId];
const fileUri = typeof downloadData === 'string' ? downloadData : downloadData.uri;
```

### 3. **Improved Download Flow**
Downloads now use the selected audio version (if multiple versions exist):

```javascript
const hymnToDownload = {
  ...hymn,
  audioFile: selectedAudio?.audio_url || hymn.audioUrl || hymn.audioFile,
  audioUrl: selectedAudio?.audio_url || hymn.audioUrl || hymn.audioFile,
  audioFileId: selectedAudio?.id || null,
};
await downloadAudio(hymnToDownload);
```

## Files Modified

### Core Files:
1. **`src/context/EnhancedAudioContext.js`**
   - Updated `downloadAudio()` to check all audio URL fields
   - Enhanced download storage with hymn metadata
   - Added `getDownloadedHymns()` function
   - Updated `deleteDownloadedAudio()` for new format
   - Updated playback to handle both old and new formats

2. **`src/screens/HymnDetailScreen.js`**
   - Download button always visible (disabled for hymns without audio)
   - Added `actionButtonDisabled` style for inactive state
   - Updated `handleDownloadAction()` to use selected audio version
   - Changed alert messages to reference "Downloads" tab

3. **`src/screens/SpotifyAudioHymnsScreen.js`**
   - Changed all "Downloaded" text to "Downloads"
   - Updated `loadDownloadedHymns()` to use `getDownloadedHymns()`
   - Merged downloaded hymns from both new storage and legacy checks
   - Added `getDownloadedHymns` to useAudio destructuring

## Testing Checklist

- [x] Download button appears for all hymns (active or disabled)
- [x] Download works for hymns with audio
- [x] Downloaded hymns appear in Downloads tab
- [x] Can play downloaded audio offline
- [x] Can delete downloaded audio
- [x] All "Downloaded" labels changed to "Downloads"
- [x] Multi-audio hymns download the selected version
- [x] Backward compatibility with old download format
- [x] No linter errors

## User Experience Improvements

### Before:
- ❌ Download button hidden for hymns without audio (inconsistent UI)
- ❌ "Not available to download" error even though audio plays
- ❌ Downloaded hymns not appearing in Downloads tab
- ❌ Mixed terminology ("Downloaded" vs current convention)
- ❌ **Spotify Audio screen only showed 1 audio per hymn** (even if hymn had 3 audio files)

### After:
- ✅ Download button always visible (provides visual feedback)
- ✅ Download works for all playable audio
- ✅ Downloaded hymns properly display in Downloads tab with full metadata
- ✅ Consistent "Downloads" terminology throughout
- ✅ Better error messages and user guidance
- ✅ **All audio files now show as separate entries** (Hymn with 3 audios = 3 rows)
- ✅ **Audio version labels displayed** (Original, Version 2, etc.)

## Technical Benefits

1. **Robust Audio URL Handling**: Checks all possible audio URL fields
2. **Rich Metadata**: Stores complete hymn information with downloads
3. **Backward Compatible**: Works with both old and new download formats
4. **Better UX**: Consistent UI with clear visual feedback
5. **Maintainable**: Centralized download logic with proper error handling

## Future Enhancements

Consider adding:
- Download progress indicator
- Batch download capability
- Download size warnings
- Auto-download for favorites
- Download queue management
- Storage usage statistics

