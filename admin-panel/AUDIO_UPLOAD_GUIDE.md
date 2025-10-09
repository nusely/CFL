# 🎵 Audio Upload Guide for Admin Panel

## Date: October 9, 2025

---

## 🔑 Key Rules & Policies

### **1. Primary Audio is Required First** ⚠️
- ✅ You **MUST** upload a Primary audio before adding Secondary versions
- ❌ You **CANNOT** upload Secondary audio without a Primary
- 💡 The system will automatically disable "Secondary" option until Primary exists
- 📝 This ensures every hymn has a default audio before adding alternatives

### **2. Hymn Search Shows All Hymns** 🔍
- ✅ ALL hymns appear in search, even those with existing audio
- 🎵 Hymns with audio show a music note icon (🎵)
- 🔍 Search by title, number, or collection
- 📋 Results are sorted by collection, then by hymn number
- ✨ No need to manually unhide hymns after uploading

---

## 📋 **Audio File Naming Convention:**

### Format:
```
{COLLECTION}_{NUMBER}_{Title_With_Underscores}.mp3
```

### Examples:
```
LIS_037_Master_The_Tempest_Is_Raging.mp3
TAB_010_Amazing_Grace.mp3
HYMN_B_005_How_Great_Thou_Art.mp3
OTHERS_001_Blessed_Assurance.mp3
```

---

## 🔧 **Auto-Generation Rules:**

### Collection:
- Use hymn's collection value
- Examples: `LIS`, `TAB`, `HYMN B`, `OTHERS`
- Spaces are replaced with underscores: `HYMN B` → `HYMN_B`

### Number:
- Padded to 3 digits with leading zeros
- Examples: `1` → `001`, `37` → `037`, `123` → `123`

### Title:
- Remove special characters (keep only letters, numbers, spaces)
- Replace spaces with underscores
- Examples:
  - `"Master The Tempest Is Raging"` → `Master_The_Tempest_Is_Raging`
  - `"God's Love"` → `Gods_Love`
  - `"O Come, All Ye Faithful!"` → `O_Come_All_Ye_Faithful`

### Extension:
- Always `.mp3`

---

## 🎯 **Current Implementation:**

The admin panel already has auto-generation! It triggers when you:
1. Check the "Has Audio" checkbox
2. If `audioFile` is empty, it auto-generates the name

### Code (from HymnEditor.js):
```javascript
// Auto-generate audio file name when hasAudio is checked
if (field === 'hasAudio' && value && !updated.audioFile) {
  const collection = updated.collection || 'LIS';
  const number = updated.number || '001';
  const title = updated.title ? 
    updated.title.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_') : 
    'Unknown';
  updated.audioFile = `${collection}_${number.padStart(3, '0')}_${title}.mp3`;
  console.log('🎵 Auto-generated audio file name:', updated.audioFile);
}
```

---

## 📤 **How to Upload Audio (Current Process):**

### Step 1: Edit Hymn
1. Open admin panel
2. Go to Hymns page
3. Click "Edit" on a hymn

### Step 2: Enable Audio
1. Check "Has Audio" checkbox ✅
2. Audio file name auto-generates!
   - Shows in "Audio File" field
   - Example: `LIS_037_Master_The_Tempest_Is_Raging.mp3`

### Step 3: Upload to Storage
**Currently:** You need to manually upload to Supabase Storage

**File path in Supabase Storage:**
```
/audio/{COLLECTION}_{NUMBER}_{Title}.mp3
```

Example:
```
/audio/LIS_037_Master_The_Tempest_Is_Raging.mp3
```

### Step 4: Get URL
After upload, Supabase gives you a public URL:
```
https://...supabase.co/storage/v1/object/public/audio/LIS_037_Master_The_Tempest_Is_Raging.mp3
```

### Step 5: Save URL (Optional)
- You can paste this URL in "Audio URL" field
- Or leave it empty if using file name only

---

## 🚀 **Enhanced Upload Feature (To Add):**

Let me create a file upload component that:
1. ✅ Auto-generates file name
2. ✅ Uploads to Supabase Storage
3. ✅ Shows upload progress
4. ✅ Automatically saves URL
5. ✅ No manual steps!

### Features:
- **Drag & Drop** - Drop audio files
- **Auto-rename** - Uses naming convention
- **Progress Bar** - See upload status
- **Validation** - Only MP3 files
- **One-click** - Upload and save

---

## 📊 **Storage Structure:**

### Supabase Storage Bucket: `audio`

### File Organization:
```
audio/
├── LIS_001_*.mp3
├── LIS_002_*.mp3
├── ...
├── TAB_001_*.mp3
├── TAB_002_*.mp3
├── ...
├── HYMN_B_001_*.mp3
└── OTHERS_001_*.mp3
```

### Public URL Pattern:
```
https://{PROJECT}.supabase.co/storage/v1/object/public/audio/{FILENAME}
```

---

## 🔧 **Implementation Plan:**

### 1. Create Supabase Storage Bucket
```sql
-- Create 'audio' bucket if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('audio', 'audio', true);
```

### 2. Set Storage Policies
```sql
-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload audio"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'audio');

-- Allow public read access
CREATE POLICY "Public can read audio"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'audio');
```

### 3. Add Upload Component to HymnEditor
```javascript
const AudioUploader = ({ hymn, onUploadComplete }) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const generateFileName = () => {
    const collection = hymn.collection.replace(/\s+/g, '_');
    const number = hymn.number.padStart(3, '0');
    const title = hymn.title
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .replace(/\s+/g, '_');
    return `${collection}_${number}_${title}.mp3`;
  };

  const handleUpload = async (file) => {
    const fileName = generateFileName();
    // Upload to Supabase
    // Update hymn with URL
  };

  return (
    <div>
      <input type="file" accept=".mp3" onChange={handleUpload} />
      {uploading && <ProgressBar progress={progress} />}
    </div>
  );
};
```

---

## 📝 **Manual Naming Reference:**

If you need to manually name files:

### Step 1: Get Collection
- From hymn collection field
- Replace spaces with `_`

### Step 2: Format Number
- Pad to 3 digits
- Use JavaScript: `number.padStart(3, '0')`

### Step 3: Format Title
- Remove special chars: `.replace(/[^a-zA-Z0-9\s]/g, '')`
- Replace spaces: `.replace(/\s+/g, '_')`

### Step 4: Combine
```javascript
const fileName = `${collection}_${number}_${title}.mp3`;
```

### Full Function:
```javascript
function generateAudioFileName(hymn) {
  const collection = (hymn.collection || 'LIS').replace(/\s+/g, '_');
  const number = (hymn.number || '001').padStart(3, '0');
  const title = (hymn.title || 'Unknown')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .replace(/\s+/g, '_');
  
  return `${collection}_${number}_${title}.mp3`;
}
```

---

## ✅ **Current Status:**

### Working:
- ✅ Auto-generation when checking "Has Audio"
- ✅ Proper naming convention
- ✅ Stores in database

### To Add:
- 🔄 File upload component
- 🔄 Direct Supabase Storage integration
- 🔄 Progress indicator
- 🔄 Drag & drop support

---

## 🎯 **Quick Start:**

1. **Edit any hymn**
2. **Check "Has Audio"**
3. **See auto-generated name:** `{COLLECTION}_{NUMBER}_{Title}.mp3`
4. **Currently:** Upload manually to Supabase
5. **Future:** Click "Upload Audio" button!

---

**The naming convention is already implemented and working!** ✅

**Next step:** Add the file upload UI component for easy uploads! 🚀

