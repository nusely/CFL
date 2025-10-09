# 🔧 Fix: Primary Audio 404 Error

## Problem

**Symptoms:**
- Playing OTHERS #471 "A Charge to Keep I Have"
- Primary audio fails with 404: `https://audio.cflhymnal.com/OTHERS_471_A_Charge_to_Keep_I_Have.mp3`
- Secondary audio works: `https://audio.cflhymnal.com/OTHERS_471_A_Charge_to_Keep_I_Have_SEC1.mp3`
- Wrong hymn title showing (LIS #37 "Master the Tempest" instead of OTHERS #471)

**Root Causes:**
1. Primary audio file doesn't exist in Cloudflare R2 (but database entry exists)
2. Secondary audio was uploaded and works fine
3. FlatList rendering wrong hymn (React Native virtualization issue)

---

## Solutions

### Solution 1: Delete Invalid Primary Audio Entry (Recommended)

**Run this SQL in Supabase:**

```sql
-- Find OTHERS #471 audio files
SELECT * FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'OTHERS' AND h.number = '471';

-- Delete the primary audio entry if it doesn't work
DELETE FROM hymn_audio_files
WHERE id = (
  SELECT haf.id 
  FROM hymn_audio_files haf
  JOIN hymns h ON h.id = haf.hymn_id
  WHERE h.collection = 'OTHERS' 
    AND h.number = '471'
    AND haf.audio_type = 'primary'
);

-- Verify deletion
SELECT * FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'OTHERS' AND h.number = '471';
```

**After deletion:**
- Only SEC1 will exist
- App will auto-select SEC1 as the default audio
- No more 404 errors

---

### Solution 2: Upload the Primary Audio File

**Steps:**
1. Go to Admin Panel → Audio Management
2. Search for "OTHERS #471"
3. Click "Upload Audio"
4. Select the hymn
5. Ensure "Primary" audio type is selected
6. Upload the file: `OTHERS_471_A_Charge_to_Keep_I_Have.mp3`
7. This will replace the broken primary audio entry

---

### Solution 3: Fix Wrong Hymn Title Display

The FlatList is showing the wrong hymn (LIS #37 instead of OTHERS #471). This is a React Native virtualization issue.

**Quick Fix:**
```javascript
// In SpotifyAudioHymnsScreen.js or wherever you're rendering the list
<FlatList
  data={filteredHymns}
  keyExtractor={(item) => `hymn-${item.id}`} // ✅ Ensure unique keys
  removeClippedSubviews={false} // ✅ Disable virtualization
  // ... other props
/>
```

---

## Why This Happened

### Timeline:
1. You tried to upload Primary audio for OTHERS #471
2. Upload appeared to succeed (database entry created)
3. But the file didn't actually upload to Cloudflare R2 (or upload failed silently)
4. You then uploaded Secondary audio (SEC1)
5. SEC1 uploaded successfully
6. Now: Database thinks Primary exists, but file is missing → 404

### Why Secondary Works:
- SEC1 file actually exists in R2
- URL is correct: `https://audio.cflhymnal.com/OTHERS_471_A_Charge_to_Keep_I_Have_SEC1.mp3`

### Why Primary Fails:
- Database entry exists
- But file is missing from R2
- URL is correct but file not found: `https://audio.cflhymnal.com/OTHERS_471_A_Charge_to_Keep_I_Have.mp3`

---

## Prevention

To prevent this in the future, I recommend:

### 1. Add Upload Verification

Modify `/api/upload-audio` to verify the upload succeeded:

```javascript
// After uploading to R2
const uploadResult = await R2Service.uploadFile(...);

// Verify the file is accessible
const verifyResponse = await fetch(uploadResult.url, { method: 'HEAD' });
if (!verifyResponse.ok) {
  throw new Error('File upload verification failed - file not accessible');
}

// Only then insert into database
await supabase.from('hymn_audio_files').insert(...);
```

### 2. Add Retry Logic

If upload fails, show error and allow retry instead of silently failing.

### 3. Add Audio File Validation

Before marking an audio file as "active", verify it's actually accessible:

```javascript
const validateAudioFile = async (url) => {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    return false;
  }
};
```

---

## Immediate Action Required

**Option A: Delete the broken primary audio entry (fastest)**
```sql
DELETE FROM hymn_audio_files
WHERE id IN (
  SELECT haf.id 
  FROM hymn_audio_files haf
  JOIN hymns h ON h.id = haf.hymn_id
  WHERE h.collection = 'OTHERS' 
    AND h.number = '471'
    AND haf.audio_type = 'primary'
);
```

**Option B: Re-upload the primary audio file**
1. Go to Admin Panel
2. Find OTHERS #471
3. Upload the primary audio again
4. This will replace the broken entry

---

## Testing After Fix

1. Open hymn OTHERS #471
2. Tap play button
3. Should play audio (either SEC1 if primary deleted, or primary if re-uploaded)
4. No 404 errors
5. Correct hymn title displays

---

## Files to Check

- `hymn-app/admin-panel/database/check-others-471-audio.sql` (diagnostic script)
- `hymn-app/admin-panel/pages/api/upload-audio.js` (upload logic)
- `hymn-app/src/screens/HymnDetailScreen.js` (playback logic)

---

## Status
⚠️ **ACTION REQUIRED** - Choose Solution 1 (delete) or Solution 2 (re-upload) to fix the 404 error.


