# 🎵 Multi-Audio Upload - Testing Guide

## Date: October 9, 2025

---

## 🚀 **Quick Start Testing**

### Step 1: Run Database Scripts (If Not Done)

**Run these in Supabase SQL Editor (in order):**

1. **Create Multi-Audio Table:**
   ```
   File: hymn-app/admin-panel/database/create-hymn-audio-files-table.sql
   ```

2. **Fix RLS Permissions:**
   ```
   File: hymn-app/admin-panel/database/fix-hymn-audio-files-rls.sql
   ```

3. **Add Analytics Tracking:**
   ```
   File: hymn-app/admin-panel/database/update-interactions-for-multi-audio.sql
   ```

---

## 🎯 **Test Scenario 1: Upload Primary Audio**

### Steps:

1. **Start Admin Panel:**
   ```bash
   cd hymn-app/admin-panel
   npm run dev
   ```

2. **Open Browser:**
   ```
   http://localhost:3000
   ```

3. **Login:**
   - Email: `admin1@cflhymnal.com`
   - Password: (your admin password)

4. **Navigate to Audio Management:**
   - Click "Audio" in sidebar
   - OR click "Audio Management" on dashboard

5. **Upload Primary Audio:**
   - Click "Upload to Cloudflare R2"
   - Select a hymn (e.g., LIS #50 "How Great Thou Art")
   - Audio Type: Should auto-select "Primary"
   - Label: Leave as "Original" or customize
   - Drop an audio file (MP3, WAV, etc.)
   - Watch it auto-generate filename: `LIS_050_How_Great_Thou_Art.mp3`
   - Click "Upload to Cloudflare R2"

6. **Verify:**
   - ✅ Upload progress shows
   - ✅ Success message appears
   - ✅ File shows in "Existing Audio Files" section
   - ✅ Shows: "🎵 Primary 'Original'"

---

## 🎯 **Test Scenario 2: Upload Secondary Audio**

### Steps:

1. **Select Same Hymn:**
   - Select the same hymn you just uploaded (e.g., LIS #50)

2. **See Existing Audio:**
   ```
   📊 Existing Audio Files (1)
   ┌────────────────────────────────────┐
   │ 🎵 Primary "Original"          [🗑]│
   │ LIS_050_How_Great_Thou_Art.mp3    │
   └────────────────────────────────────┘
   ```

3. **Upload Secondary:**
   - Audio Type: Should auto-select "Secondary (SEC1)"
   - Label: Enter "Choir Version" (or any label)
   - Drop a different audio file
   - Auto-generated filename: `LIS_050_How_Great_Thou_Art_SEC1.mp3`
   - Click "Upload to Cloudflare R2"

4. **Verify:**
   - ✅ Upload succeeds
   - ✅ Now shows 2 audio files:
     ```
     📊 Existing Audio Files (2)
     ┌────────────────────────────────────┐
     │ 🎵 Primary "Original"          [🗑]│
     │ LIS_050_How_Great_Thou_Art.mp3    │
     ├────────────────────────────────────┤
     │ 🎼 Secondary 1 "Choir Version" [🗑]│
     │ LIS_050_How_Great...SEC1.mp3      │
     └────────────────────────────────────┘
     ```

---

## 🎯 **Test Scenario 3: Upload More Secondary**

### Steps:

1. **Upload SEC2:**
   - Same hymn (LIS #50)
   - Audio Type: "Secondary (SEC2)"
   - Label: "Spanish Version"
   - Drop file
   - Filename: `LIS_050_How_Great_Thou_Art_SEC2.mp3`
   - Upload ✅

2. **Upload SEC3:**
   - Audio Type: "Secondary (SEC3)"
   - Label: "Instrumental"
   - Drop file
   - Filename: `LIS_050_How_Great_Thou_Art_SEC3.mp3`
   - Upload ✅

3. **Verify:**
   - ✅ Shows 4 audio files total
   - ✅ Each has unique SEC number
   - ✅ All show correct labels

---

## 🎯 **Test Scenario 4: Delete Audio**

### Steps:

1. **Click Delete Button:**
   - Click 🗑 next to "Spanish Version"

2. **Confirm:**
   - Popup asks: "Delete this audio file?"
   - Shows filename
   - Click OK

3. **Verify:**
   - ✅ Audio file disappears from list
   - ✅ Count updates: "Existing Audio Files (3)"
   - ✅ File deleted from Cloudflare R2
   - ✅ Database record removed

---

## 🎯 **Test Scenario 5: Replace Primary Audio**

### Steps:

1. **Select Hymn with Primary:**
   - Choose hymn with existing primary audio

2. **Try to Upload Primary:**
   - Audio Type: Select "Primary"
   - See warning: "⚠️ This will replace the existing primary audio"
   - Drop new file

3. **Confirm Replacement:**
   - Warning shows:
     ```
     ⚠️ Replace Existing Audio?
     
     Current: LIS_050_How_Great_Thou_Art.mp3
     
     This will PERMANENTLY DELETE the old audio
     
     [Yes, Replace Audio] [Cancel]
     ```
   - Click "Yes, Replace Audio"

4. **Verify:**
   - ✅ Old audio deleted
   - ✅ New audio uploaded
   - ✅ Still shows as Primary
   - ✅ Only 1 primary exists

---

## 📱 **Test Scenario 6: Mobile App Integration**

### Steps:

1. **Start Mobile App:**
   ```bash
   cd hymn-app
   npm start
   ```

2. **Open Hymn:**
   - Navigate to LIS #50 (or hymn with multiple audio)

3. **Check Audio Selector:**
   - Should see:
     ```
     🎵 3 Audio Versions
     
     ✅ 🎵 Original (Default)
        🎼 Choir Version
        🎼 Instrumental
     ```

4. **Select Different Version:**
   - Tap "Choir Version"
   - Check mark moves to it ✅

5. **Play Audio:**
   - Tap play button
   - Should play selected version

6. **Verify Tracking:**
   - Check console logs:
     ```
     ✅ Play tracked: { userId, hymnId: 50, audioFileId: 2 }
     ```

---

## 🔍 **Test Scenario 7: Verify Database**

### In Supabase SQL Editor:

1. **Check Audio Files:**
   ```sql
   SELECT * FROM hymn_audio_files 
   WHERE hymn_id = 50 
   ORDER BY audio_order;
   ```

   Expected:
   ```
   id | hymn_id | audio_type | audio_order | audio_label
   ---|---------|------------|-------------|-------------
   1  | 50      | primary    | 1           | Original
   2  | 50      | secondary  | 2           | Choir Version
   3  | 50      | secondary  | 3           | Instrumental
   ```

2. **Check Analytics View:**
   ```sql
   SELECT * FROM audio_file_analytics 
   WHERE hymn_id = 50;
   ```

3. **Check Hymn Summary:**
   ```sql
   SELECT * FROM hymn_audio_summary 
   WHERE hymn_id = 50;
   ```

   Should show:
   - `total_audio_files: 3`
   - `primary_count: 1`
   - `secondary_count: 2`

---

## 🐛 **Common Issues & Fixes**

### Issue 1: Upload Fails with 401 Error

**Symptom:**
```
Error: Unauthorized
```

**Fix:**
```sql
-- Run this in Supabase:
Run: hymn-app/admin-panel/database/fix-hymn-audio-files-rls.sql
```

---

### Issue 2: Can't See Existing Audio

**Symptom:**
- "Existing Audio Files" section is empty

**Fix:**
1. Check if hymn actually has audio
2. Run migration script:
   ```sql
   Run: hymn-app/admin-panel/database/create-hymn-audio-files-table.sql
   ```

---

### Issue 3: Delete Button Doesn't Work

**Symptom:**
- Click delete, nothing happens

**Fix:**
- Check browser console for errors
- Ensure RLS policies allow delete:
  ```sql
  Run: hymn-app/admin-panel/database/fix-hymn-audio-files-rls.sql
  ```

---

### Issue 4: Mobile App Doesn't Show Audio Selector

**Symptom:**
- No audio selector visible

**Possible Causes:**
- Only 1 audio file (selector only shows for 2+)
- Audio files not loading

**Fix:**
1. Upload at least 2 audio files
2. Check console logs for errors
3. Verify `HymnAudioService.getAudioFilesForHymn()` works

---

## ✅ **Success Checklist**

### Admin Panel:
- [ ] Can upload primary audio
- [ ] Can upload secondary audio (SEC1, SEC2, etc.)
- [ ] Auto-generates correct filenames
- [ ] Shows existing audio files
- [ ] Can delete audio files
- [ ] Can replace primary audio
- [ ] Sees delete confirmation
- [ ] Upload progress bar works
- [ ] Success messages appear

### Cloudflare R2:
- [ ] Files upload to R2
- [ ] Correct naming convention
- [ ] Public URLs work
- [ ] Old files deleted when replaced

### Database:
- [ ] Records inserted into `hymn_audio_files`
- [ ] Correct audio_type and audio_order
- [ ] Labels saved correctly
- [ ] Can query views successfully

### Mobile App:
- [ ] Loads audio files on hymn detail
- [ ] Shows audio selector (when 2+)
- [ ] Can select different versions
- [ ] Play button works
- [ ] Plays selected version
- [ ] Tracks plays with audio_file_id

### Analytics:
- [ ] Tracks which audio played
- [ ] `audio_file_analytics` view works
- [ ] `hymn_audio_analytics` view works
- [ ] Console shows tracking logs

---

## 📊 **Test Data Suggestions**

### Good Test Hymns:

1. **LIS #37** - "MASTER THE TEMPEST IS RAGING"
   - Upload Primary: "Original"
   - Upload SEC1: "Choir Version"
   - Upload SEC2: "Spanish"

2. **LIS #50** - "How Great Thou Art"
   - Upload Primary: "Original"
   - Upload SEC1: "Instrumental"
   - Upload SEC2: "Acapella"

3. **TAB #12** - (Any TAB hymn)
   - Upload Primary: "Original"
   - Upload SEC1: "Organ Version"

---

## 🎯 **Expected Results**

### After Testing:

1. **Admin Panel:**
   - ✅ Can manage multiple audio per hymn
   - ✅ Clear visual indicators
   - ✅ Easy delete/replace

2. **Mobile App:**
   - ✅ Users see all audio versions
   - ✅ Can choose preferred version
   - ✅ Smooth playback

3. **Analytics:**
   - ✅ Track which versions popular
   - ✅ Per-audio statistics
   - ✅ Primary vs Secondary comparison

4. **Storage:**
   - ✅ All files in Cloudflare R2
   - ✅ Organized naming
   - ✅ No orphaned files

---

## 🚀 **Quick Test (5 Minutes)**

### Fastest way to test everything:

```bash
# Terminal 1 - Admin Panel
cd hymn-app/admin-panel
npm run dev

# Terminal 2 - Mobile App  
cd hymn-app
npm start
```

**Then:**
1. Open admin panel (localhost:3000)
2. Upload 3 audio files to same hymn
3. Open mobile app
4. Navigate to that hymn
5. See audio selector with 3 options
6. Select each and play
7. ✅ SUCCESS!

---

**Ready to test! Let me know if you encounter any issues.** 🚀🎵✨


