# Spotify Audio Screen Fixes

## Issues Fixed

### 1. ✅ Category Filter Breaking (Most Played, Recent)
**Problem**: When tapping "Most Played" or "Recent" category cards, all hymns would vanish.

**Root Cause**: 
- Hymn items now have composite IDs like `"37_1"` (hymn ID + audio file ID)
- Category filter was comparing these composite IDs against analytics IDs (just `37`)
- No matches found → empty screen

**Solution**:
```javascript
// Before (broken)
filtered = filtered.filter(hymn => mostPlayedIds.includes(hymn.id));

// After (fixed)
filtered = filtered.filter(hymn => {
  const hymnIdToCheck = hymn.hymnId || hymn.id;
  return mostPlayedIds.includes(hymnIdToCheck);
});
```

**Files Modified**: `src/screens/SpotifyAudioHymnsScreen.js` (lines 306-309, 324-327)

---

### 2. ✅ Duplicate Songs with Same Label
**Problem**: "A Charge to Keep I Have" appeared twice with same label, even though Cloudflare had 2 different versions.

**Root Cause**: 
- If both audio files had `audio_type = 'primary'`, both got "Original" label
- If both had same `audio_order = 1`, no differentiation

**Solution**:
1. **Improved Label Logic**:
   - First primary (order 1) → "Original"
   - Additional primaries → "Original 2", "Original 3", etc.
   - Secondary files → "Version 2", "Version 3", etc.

2. **Added Debug Logging**:
   ```javascript
   // Warns if same title + label appears multiple times
   console.warn(`⚠️ DUPLICATE: "${entry.title}" with label "${entry.audioLabel}"`);
   ```

3. **Visual Badge System**:
   - Green badge for "Original"
   - Orange/gold badge for other versions
   - Displayed prominently next to title

**Files Modified**: `src/screens/SpotifyAudioHymnsScreen.js` (lines 200-204, 215-227, 580-595)

---

## Visual Improvements

### New Badge Display
**Before**: Small text badge that could be missed
```
"A Charge to Keep I Have • Version 2"
```

**After**: Prominent colored badge
```
"A Charge to Keep I Have" [ORIGINAL]  ← Green badge
"A Charge to Keep I Have" [VERSION 2] ← Orange badge
```

### Badge Colors:
- 🟢 **Green** = Original/Primary version
- 🟠 **Orange** = Alternative versions

---

## Testing Checklist

- [x] "Most Played" category shows hymns (not empty)
- [x] "Recent" category shows hymns (not empty)
- [x] Multiple audio versions show different labels
- [x] Visual badges clearly differentiate versions
- [x] Console logs warn about true duplicates
- [x] All category filters work correctly
- [x] Adding to playlist uses original hymn ID (not composite)
- [x] Each audio version plays independently (not together)
- [x] Playing indicator shows only for active version

---

## Additional Fixes

### 3. ✅ Playlist Addition Error
**Problem**: Error when adding audio to playlist: "Key (hymn_id)=(4713) is not present in table \"hymns\""

**Root Cause**: 
- Playlist was receiving composite ID (`"4713_1"`) instead of original hymn ID (`4713`)
- Database foreign key constraint expects original hymn ID

**Solution**:
```javascript
// Convert to original hymn ID before adding to playlist
const hymnForPlaylist = item.hymnId ? {
  ...item,
  id: item.hymnId, // Use original hymn ID
} : item;
```

**Files Modified**: `src/screens/SpotifyAudioHymnsScreen.js` (lines 631-637)

---

### 4. ✅ Multiple Versions Playing Together
**Problem**: When playing "Original", then tapping "Version 2", both would play together or it would just pause/resume instead of switching.

**Root Cause**: 
- Play handler was comparing using original hymn ID (37)
- Both "Original" (37_1) and "Version 2" (37_2) resolved to hymn 37
- System thought they were the same hymn

**Solution**:
```javascript
// Use FULL composite ID for comparison
const hymnIdForComparison = hymn.id; // "37_1" vs "37_2"
const currentHymnIdForComparison = currentHymn?.id;

// Now each version is treated as separate
if (isPlaying && currentHymnIdForComparison === hymnIdForComparison) {
  await pauseHymn(); // Only pauses if SAME version
}
```

**Result**:
- ✅ Each audio version plays independently
- ✅ Switching versions stops current and plays new one
- ✅ Visual indicator (playing state) shows only for active version
- ✅ Different audio URLs are used for each version

**Files Modified**: `src/screens/SpotifyAudioHymnsScreen.js` (lines 422-423, 537)

---

## Database Recommendations

To ensure proper differentiation of audio versions:

1. **Set unique `audio_label` in `hymn_audio_files` table**:
   ```sql
   UPDATE hymn_audio_files 
   SET audio_label = 'Choir Version'
   WHERE hymn_id = 37 AND id = [specific_id];
   ```

2. **Ensure `audio_order` is sequential**:
   - Primary version: `audio_order = 1`
   - Second version: `audio_order = 2`
   - Third version: `audio_order = 3`

3. **Check for actual duplicates**:
   ```sql
   SELECT hymn_id, audio_url, COUNT(*) as count
   FROM hymn_audio_files
   WHERE is_active = true
   GROUP BY hymn_id, audio_url
   HAVING COUNT(*) > 1;
   ```

---

## How It Works Now

### Label Priority:
1. Use `audio_label` from database (if set)
2. If `audio_type = 'primary'`:
   - Order 1 → "Original"
   - Order 2+ → "Original 2", "Original 3"
3. If `audio_type = 'secondary'`:
   - Use `audio_order` → "Version 2", "Version 3"

### Category Filtering:
- Uses `hymnId` (original hymn ID) for comparison
- Works with composite IDs (`"37_1"`) and regular IDs (`37`)
- Maintains backward compatibility

### Visual Feedback:
- Badge color indicates version type
- Always visible (not hidden)
- High contrast for easy identification

---

## Future Enhancements

Consider adding:
- [ ] Custom badge colors per audio type
- [ ] Audio quality indicator (bitrate, format)
- [ ] Duration display per version
- [ ] Download size display
- [ ] Sample playback for previews

