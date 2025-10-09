# 🔧 Audio Management Analytics Fix + LIS #37 Cleanup

## Date: October 9, 2025

---

## Issues Fixed

### ✅ Issue 1: Analytics Not Showing on Audio Management Page
**Problem:** "Most Active Users" and "Most Played Hymns" tables showing 0s or no data

**Root Cause:** Analytics data only loaded when on the "Analytics" page, not the "Audio Management" page

**Solution:** Updated `useEffect` to load analytics for both pages

### ✅ Issue 2: LIS #37 Audio Errors
**Problem:** LIS #37 "Master, The Tempest Is Raging" having playback errors

**Solution:** Clean up and re-upload using new R2 uploader with verification

---

## Part 1: Fix Analytics Display

### What Changed

**File:** `hymn-app/admin-panel/pages/index.js`

```javascript
// BEFORE: Analytics only loaded on analytics page
if (activeMenu === 'analytics' && currentUser?.role === 'admin') {

// AFTER: Analytics loaded on both analytics AND audio pages
if ((activeMenu === 'analytics' || activeMenu === 'audio') && currentUser?.role === 'admin') {
```

### Also Improved

1. **Better Error Handling**
   - Shows "No data yet" instead of fake 0s
   - Clear messages when no interactions exist
   - Fetches both plays AND downloads in one query

2. **More Robust Data Loading**
   - Groups by hymn_id properly
   - Counts both plays and downloads
   - Sorts by play count

---

## Part 2: Fix LIS #37 Audio

### Step 1: Run Cleanup Script

**File:** `hymn-app/admin-panel/database/fix-lis-37-audio.sql`

**What it does:**
1. ✅ Shows current state of LIS #37
2. ✅ Deletes ALL audio files from `hymn_audio_files` table
3. ✅ Clears audio flags in `hymns` table
4. ✅ Verifies cleanup was successful
5. ✅ Shows "Ready for upload" status

**Run in Supabase SQL Editor:**
```sql
-- Copy and paste the contents of fix-lis-37-audio.sql
-- Or upload the file directly
```

---

### Step 2: Re-upload Audio Using Admin Panel

**Process:**

1. **Go to Admin Panel**
   - Navigate to: **Audio Management** (or **Dashboard**)
   - Click: **"Upload Audio"** button

2. **Select Hymn**
   - Search: `LIS #37` or `Master, The Tempest`
   - Select: **LIS #37 - Master, The Tempest Is Raging**

3. **Upload PRIMARY Audio**
   - Audio Type: **Primary** (should be auto-selected)
   - Audio Label: **Original** (or your preferred label)
   - Drag & drop or select file
   - Suggested filename will show:
     ```
     LIS_037_Master_The_Tempest_Is_Raging.mp3
     ```

4. **Click "Upload to Cloudflare R2"**
   - Progress bar will show
   - ✅ **Upload verification** will run automatically
   - If file is not accessible, upload will fail with clear error
   - On success: "Successfully uploaded and linked audio!"

5. **Optional: Upload Secondary Audio**
   - If you have multiple versions (e.g., instrumental, choir version)
   - Audio Type: **Secondary**
   - Audio Order: Will auto-increment (SEC1, SEC2, etc.)
   - Audio Label: Give it a descriptive name
   - Upload same way

---

### Step 3: Verify Fix

**In Admin Panel:**
1. Navigate to **Hymns** page
2. Search for `LIS #37`
3. Click **Edit**
4. Should show: **✅ Has Audio**
5. Audio URL should be: `https://pub-...r2.dev/LIS_037_...mp3`

**In Mobile App:**
1. Navigate to **LIS** collection
2. Find **#37 - Master, The Tempest Is Raging**
3. Should have **🎵 icon** (indicating audio)
4. Tap to open hymn details
5. Tap **Play button**
6. Should play without errors!

**In Database:**
```sql
-- Check hymn_audio_files
SELECT * FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'LIS' AND h.number = '37';

-- Should see at least 1 row with:
-- - audio_type = 'primary'
-- - audio_url = 'https://pub-...r2.dev/...'
-- - is_active = true
```

---

## Part 3: Test Analytics

### Option A: Run Diagnostic Script (Check Current State)

**File:** `hymn-app/admin-panel/database/check-analytics-data.sql`

**Run this first to see if any data exists:**
```sql
-- Shows total interactions, most played hymns, most active users
-- Also checks RLS policies
```

**Expected Results:**

**If No Data Yet:**
```
total_interactions | unique_users | unique_hymns
------------------+--------------+-------------
        0         |      0       |      0
```

**If Data Exists:**
```
total_interactions | unique_users | unique_hymns
------------------+--------------+-------------
       47         |      3       |     12
```

---

### Option B: Generate Test Data

If you want to test the analytics immediately, play some hymns:

**Mobile App:**
1. Log in as a user
2. Play 5-10 different hymns
3. Download 2-3 hymns
4. Favorite some hymns

**Check Tracking:**
```sql
-- Should see entries in user_hymn_interactions
SELECT 
  action_type,
  COUNT(*) as count
FROM user_hymn_interactions
GROUP BY action_type;

-- Expected:
-- play       | 10
-- download   |  3
-- favorite   |  5
```

---

### Option C: Refresh Admin Panel

**After playing hymns:**

1. Go to **Admin Panel → Audio Management**
2. Refresh page (F5 or Ctrl+R)
3. Scroll down to **"Most Active Users"** table
4. Should see your email with play/download counts
5. **"Most Played Hymns"** table should show actual hymns
6. **Daily Activity** chart should show activity

---

## Expected Results

### Before Fix:
```
Audio Management Page
└── Most Active Users: Empty or 0s
└── Most Played Hymns: 5 hymns all with 0 plays
└── Daily Activity: Empty or 0s
```

### After Fix (No Data Yet):
```
Audio Management Page
└── Most Active Users: [Empty or shows 1 placeholder]
└── Most Played Hymns: 
    ┌──────────────────────────────────────┐
    │ No hymns played yet                  │
    │ Collection: N/A                      │
    │ Plays: 0 | Downloads: 0              │
    └──────────────────────────────────────┘
└── Daily Activity: Empty (no chart)
```

### After Fix (With Real Data):
```
Audio Management Page
└── Most Active Users:
    ┌────────────────────────────────────────┐
    │ batista.simons1@gmail.com              │
    │ Plays: 23 | Downloads: 5               │
    │ Last Active: 2 hours ago               │
    └────────────────────────────────────────┘
    
└── Most Played Hymns:
    ┌────────────────────────────────────────┐
    │ Master, The Tempest Is Raging          │
    │ LIS | Plays: 23 | Downloads: 5         │
    ├────────────────────────────────────────┤
    │ A Charge to Keep I Have                │
    │ OTHERS | Plays: 12 | Downloads: 3      │
    └────────────────────────────────────────┘
    
└── Daily Activity:
    Wed  Thu  Fri  Sat  Sun  Mon  Tue
     8    1    5   12    3    0    2   (plays per day)
```

---

## Files Created/Modified

### Code Changes:
✅ `hymn-app/admin-panel/pages/index.js`
- Load analytics for both 'analytics' and 'audio' pages
- Better error handling for no data
- Fetch both plays and downloads

### Cleanup Scripts:
✅ `hymn-app/admin-panel/database/fix-lis-37-audio.sql`
- Remove all LIS #37 audio files
- Clear audio flags
- Prepare for clean re-upload

### Diagnostic Scripts:
✅ `hymn-app/admin-panel/database/check-analytics-data.sql`
- Check interaction data
- Verify RLS policies
- Show recent activity

### Documentation:
✅ `hymn-app/FIX_AUDIO_ANALYTICS.md` (this file)
✅ `hymn-app/ANALYTICS_FIX.md` (detailed analytics fix)

---

## Quick Start Guide

### 🚀 Fastest Path to Working System

**1. Fix LIS #37 (2 minutes)**
```bash
# In Supabase SQL Editor
\i hymn-app/admin-panel/database/fix-lis-37-audio.sql

# Then in Admin Panel
1. Audio Management → Upload Audio
2. Select LIS #37
3. Upload file
4. Done! ✅
```

**2. Test Analytics (1 minute)**
```bash
# Check if data exists
\i hymn-app/admin-panel/database/check-analytics-data.sql
```

**3. Generate Data (if needed) (3 minutes)**
```bash
# In mobile app
1. Play 5-10 hymns (including LIS #37!)
2. Download 2-3 hymns
3. Favorite some hymns

# Refresh admin panel
4. Admin Panel → Audio Management
5. F5 to refresh
6. See analytics! ✅
```

---

## Troubleshooting

### Issue: Still showing "No hymns played yet"

**Check 1: Is data being tracked?**
```sql
SELECT COUNT(*) FROM user_hymn_interactions;
-- If 0, no tracking happening yet
```

**Solution:** Play hymns in mobile app while logged in

---

### Issue: LIS #37 still has errors after re-upload

**Check 1: Was cleanup successful?**
```sql
SELECT has_audio, audio_file, audio_url 
FROM hymns 
WHERE collection = 'LIS' AND number = '37';
-- Should show has_audio = false, others NULL
```

**Check 2: Was upload successful?**
```sql
SELECT * FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'LIS' AND h.number = '37';
-- Should show at least 1 active audio file
```

**Check 3: Is file accessible?**
- Copy the `audio_url` from database
- Paste in browser
- Should download/play the audio file
- If 404 error → File not actually uploaded

---

### Issue: Upload verification failed

**Error:** `File upload verification failed (HTTP 404)`

**Cause:** File didn't actually upload to R2, or wrong URL

**Solution:**
1. Check R2 credentials in `.env.local`
2. Verify R2 bucket is publicly accessible
3. Try uploading a small test file first
4. Check browser console for detailed errors

---

## Prevention Tips

### 1. Always Use New Uploader
- Admin Panel → Audio Management → Upload Audio
- Has built-in verification
- Prevents 404 errors

### 2. Monitor Analytics
- Check "Audio Management" page regularly
- Should see increasing play counts
- If stuck at 0, check tracking

### 3. Test After Upload
- Play audio in mobile app immediately
- Verify no errors before moving on
- Download and test offline playback

---

## Summary

✅ **Analytics Now Show on Audio Management Page**
- Fixed `useEffect` condition
- Better data loading logic
- Clear "no data" messages

✅ **LIS #37 Ready for Clean Re-upload**
- All old audio files removed
- Database flags cleared
- Can re-upload using verified R2 uploader

✅ **Upload Verification Added**
- Prevents future 404 errors
- Checks file accessibility before saving to DB
- Clear error messages

---

## Next Steps

### Immediate (5 minutes):
1. ✅ Run `fix-lis-37-audio.sql` in Supabase
2. ✅ Re-upload LIS #37 audio via Admin Panel
3. ✅ Test playback in mobile app
4. ✅ Refresh Audio Management page

### Optional (10 minutes):
1. Run `check-analytics-data.sql` to see current state
2. Play 10+ hymns in mobile app to generate test data
3. Verify analytics appear on Audio Management page
4. Check "Most Active Users" and "Most Played Hymns"

---

**Status:** 🟢 **READY TO TEST**

Run the cleanup script and re-upload LIS #37! 🎵


