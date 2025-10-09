# 🎵 Multi-Audio Feature - Part 1: Backend & Admin Panel

## Date: October 9, 2025

---

## 🎯 **Objective:**

Enable hymns to have **multiple audio files**:
- **1 Primary Audio** - Main/default version
- **Multiple Secondary Audio** - Additional versions (choir, instrumental, different languages, etc.)

---

## ✅ **Part 1 Completed: Database & Admin Panel**

### 1. **Database Schema** ✅

Created `hymn_audio_files` table to store multiple audio per hymn:

```sql
CREATE TABLE public.hymn_audio_files (
    id SERIAL PRIMARY KEY,
    hymn_id INTEGER NOT NULL REFERENCES public.hymns(id) ON DELETE CASCADE,
    audio_type VARCHAR(20) NOT NULL DEFAULT 'primary', -- 'primary' or 'secondary'
    audio_order INTEGER NOT NULL DEFAULT 1, -- 1 for primary, 2+ for secondary
    audio_file TEXT NOT NULL, -- Filename
    audio_url TEXT NOT NULL, -- R2 URL
    audio_label VARCHAR(100), -- e.g., "Original", "Choir Version", "Spanish"
    duration INTEGER, -- Seconds
    file_size BIGINT, -- Bytes
    uploaded_by UUID REFERENCES auth.users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT hymn_audio_files_type_check CHECK (audio_type IN ('primary', 'secondary')),
    CONSTRAINT hymn_audio_files_order_positive CHECK (audio_order > 0),
    CONSTRAINT hymn_audio_files_unique_order UNIQUE (hymn_id, audio_order)
);
```

**Key Features:**
- ✅ Multiple audio files per hymn
- ✅ Primary (order=1) and Secondary (order=2+)
- ✅ Optional labels for user-friendly names
- ✅ File size and duration tracking
- ✅ Soft delete with `is_active` flag

---

### 2. **Naming Convention** ✅

**Primary Audio:**
```
LIS_037_Master_The_Tempest_Is_Raging.mp3
```

**Secondary Audio:**
```
LIS_037_Master_The_Tempest_Is_Raging_SEC1.mp3
LIS_037_Master_The_Tempest_Is_Raging_SEC2.mp3
LIS_037_Master_The_Tempest_Is_Raging_SEC3.mp3
```

**Format:** `{COLLECTION}_{NUMBER}_{Title}_[SEC{N}].{ext}`

---

### 3. **Database Migration** ✅

Automatically migrated existing audio from `hymns` table to `hymn_audio_files`:
- All existing audio files become "Primary" audio
- Label set to "Original"
- `has_audio` flag in `hymns` table still works for backward compatibility

---

### 4. **View for Easy Querying** ✅

Created `hymn_audio_summary` view:

```sql
SELECT 
    hymn_id,
    collection,
    number,
    title,
    total_audio_files,    -- Total count
    primary_count,         -- Primary audio count (should be 0 or 1)
    secondary_count,       -- Secondary audio count
    primary_audio_url,     -- URL of primary audio
    primary_audio_file,    -- Filename of primary audio
    all_audio_files        -- JSON array of all audio files
FROM hymn_audio_summary
WHERE hymn_id = 37;
```

---

### 5. **Admin Panel Updates** ✅

#### a. Audio Uploader Component (`AudioUploader.js`)

**New Features:**
- ✅ Shows list of existing audio files
- ✅ Audio type selector (Primary/Secondary)
- ✅ Audio label input (optional)
- ✅ Auto-generates filenames with SEC suffix
- ✅ Prevents duplicate primary audio (shows warning)
- ✅ Auto-sets type based on existing audio

**UI Preview:**

```
┌──────────────────────────────────────┐
│ 📊 Existing Audio Files (2)          │
│                                      │
│ 🎵 Primary "Original"                │
│ LIS_037_Master_The_Tempest.mp3      │
│                                      │
│ 🎼 Secondary 1 "Choir Version"       │
│ LIS_037_Master_The_Tempest_SEC1.mp3 │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Audio Type: [Secondary (SEC2) ▼]    │
│ Label: [Instrumental Version_____]   │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Drop audio file here or click        │
└──────────────────────────────────────┘
```

**Automatic Filename Generation:**
- Selecting Primary + no primary exists → `LIS_037_Title.mp3`
- Selecting Secondary + 1 secondary exists → `LIS_037_Title_SEC2.mp3`
- Changes in real-time as you select audio type

---

#### b. Admin Panel Index (`index.js`)

**New Features:**
- ✅ `loadAudioFilesForHymn()` function
- ✅ `hymnAudioFiles` state
- ✅ Auto-loads audio files when hymn is selected
- ✅ Passes audio files to `AudioUploader`
- ✅ Refreshes audio list after upload

**Flow:**
1. Select hymn → Loads existing audio files
2. Shows existing audio in uploader
3. Upload new audio → Refreshes list
4. Modal shows updated count

---

### 6. **API Endpoints** ✅

#### a. POST `/api/upload-audio`

**Enhanced to handle multi-audio:**

```javascript
{
  "fileName": "LIS_037_Title_SEC2.mp3",
  "fileData": "base64...",
  "contentType": "audio/mpeg",
  "hymnId": 37,
  "collection": "LIS",
  "audioType": "secondary",         // NEW
  "audioOrder": 3,                  // NEW
  "audioLabel": "Choir Version",    // NEW
  "isReplacement": false
}
```

**What it does:**
1. Uploads file to Cloudflare R2
2. Inserts record into `hymn_audio_files` table
3. Updates `hymns.has_audio = true` (backward compatibility)
4. Returns audio info

---

#### b. POST `/api/delete-audio`

**Existing endpoint** - Deletes audio from R2

```javascript
{
  "fileName": "LIS_037_Title_SEC1.mp3"
}
```

---

### 7. **Row Level Security (RLS)** ✅

```sql
-- Allow public to read active audio files
CREATE POLICY "Allow public to read active audio files"
ON public.hymn_audio_files FOR SELECT
TO anon, authenticated
USING (is_active = true);
```

---

## 📊 **Database Structure Comparison:**

### Before (Single Audio):
```
hymns table:
- id: 37
- title: "MASTER THE TEMPEST IS RAGING"
- has_audio: true
- audio_file: "LIS_037_Master_The_Tempest_Is_Raging.mp3"
- audio_url: "https://..."
```

### After (Multi-Audio):
```
hymns table:
- id: 37
- title: "MASTER THE TEMPEST IS RAGING"
- has_audio: true  (backward compatibility)

hymn_audio_files table:
┌────┬─────────┬──────────┬──────────┬────────────────────────────────┬───────────────┐
│ id │ hymn_id │ type     │ order    │ audio_file                     │ label         │
├────┼─────────┼──────────┼──────────┼────────────────────────────────┼───────────────┤
│ 1  │ 37      │ primary  │ 1        │ LIS_037_Master_...mp3          │ Original      │
│ 2  │ 37      │ secondary│ 2        │ LIS_037_Master_..._SEC1.mp3    │ Choir Version │
│ 3  │ 37      │ secondary│ 3        │ LIS_037_Master_..._SEC2.mp3    │ Spanish       │
└────┴─────────┴──────────┴──────────┴────────────────────────────────┴───────────────┘
```

---

## 🎨 **Admin Panel User Experience:**

### Upload Primary Audio (First Time):
```
1. Select hymn without audio
2. Audio Type: "Primary" (auto-selected)
3. Label: "Original" (auto-filled)
4. Drop file
5. Filename: LIS_037_Title.mp3 ✅
6. Upload → Success!
```

### Upload Secondary Audio:
```
1. Select hymn WITH primary audio
2. See: "📊 Existing Audio Files (1)"
   - 🎵 Primary "Original"
3. Audio Type: "Secondary (SEC1)" (auto-selected)
4. Label: "Choir Version" (user enters)
5. Drop file
6. Filename: LIS_037_Title_SEC1.mp3 ✅
7. Upload → Success!
8. Now shows: "📊 Existing Audio Files (2)"
```

### Replace Primary Audio:
```
1. Select hymn with primary audio
2. Audio Type: "Primary"
3. See warning: ⚠️ "This will replace existing primary audio"
4. Drop file
5. Confirmation dialog appears
6. Click "Yes, Replace Audio"
7. Deletes old primary → Uploads new primary ✅
```

---

## 🔧 **Files Created/Modified:**

### Created:
1. **`database/create-hymn-audio-files-table.sql`** (280 lines)
   - Creates table, indexes, triggers
   - Migrates existing data
   - Creates view
   - Sets up RLS

### Modified:
1. **`components/AudioUploader.js`** (+150 lines)
   - Multi-audio UI
   - Audio type/label selectors
   - Existing audio list
   - Filename generation with SEC suffix

2. **`pages/api/upload-audio.js`** (+50 lines)
   - Accepts audioType, audioOrder, audioLabel
   - Inserts into hymn_audio_files table
   - Maintains backward compatibility

3. **`pages/index.js`** (+50 lines)
   - `loadAudioFilesForHymn()` function
   - `hymnAudioFiles` state
   - Passes data to AudioUploader

---

## ✅ **What's Working:**

1. ✅ Database schema for multi-audio
2. ✅ Admin panel shows existing audio
3. ✅ Upload primary audio
4. ✅ Upload secondary audio (SEC1, SEC2, etc.)
5. ✅ Auto-generates filenames with SEC suffix
6. ✅ Audio labels for version identification
7. ✅ Replace primary audio with warning
8. ✅ Backward compatibility with old `hymns` table

---

## ⏳ **Next Steps (Part 2): Mobile App Integration**

### To Be Implemented:
1. ⏳ Update `SimpleHymnContext` to load audio files
2. ⏳ Update `HymnDetailScreen` to show audio selector
3. ⏳ Add UI to switch between primary/secondary audio
4. ⏳ Show audio count badge (e.g., "🎵 3 versions")
5. ⏳ Play different audio versions
6. ⏳ Test multi-audio playback

---

## 🎯 **Expected Mobile App UX:**

```
┌────────────────────────────────────┐
│ LIS #37                            │
│ MASTER THE TEMPEST IS RAGING       │
│                                    │
│ 🎵 3 Audio Versions Available      │  ← NEW!
│                                    │
│ ┌──────────────────────────────┐  │
│ │ [🎵 Original (Primary)    ▼] │  │  ← NEW! Dropdown
│ └──────────────────────────────┘  │
│                                    │
│ [❤️]  [🎵]  [▶️]  [🔇]  [➕]     │
│                                    │
│ Currently Playing: Original        │  ← NEW! Label
└────────────────────────────────────┘

Dropdown Options:
- 🎵 Original (Primary)      ← Default
- 🎼 Choir Version
- 🎼 Spanish Version
```

---

**Part 1 (Backend & Admin) is COMPLETE!** ✅  
**Ready to proceed with Part 2 (Mobile App)!** 🚀


