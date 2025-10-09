# 🎵 Audio File Naming - Current Status

## Date: October 9, 2025

---

## ✅ **Good News!**

The admin panel **SHOWS** the suggested filename, but doesn't automatically rename yet!

---

## 📋 **What Works:**

### 1. **Suggested Filename Display** ✅
When you select a hymn in the Audio Management page, it shows:

```
Suggested filename: LIS_037_Master_The_Tempest_Is_Raging.mp3
```

**Location:** Line 2476 in `pages/index.js`

```javascript
{selectedHymnForAudio && (
  <p className="text-sm text-gray-500 mt-2">
    Suggested filename: 
    <code className="bg-gray-100 px-2 py-1 rounded">
      {selectedHymnForAudio.collection}_
      {selectedHymnForAudio.number.toString().padStart(3, '0')}_
      {selectedHymnForAudio.title.replace(/[^a-zA-Z0-9]/g, '_')}.mp3
    </code>
  </p>
)}
```

### 2. **Naming Convention Info** ✅
Shows an info box with the naming convention:

```
Use this format: COLLECTION_NUMBER_Title.mp3
Example: LIS_001_God_Is_Here.mp3
```

---

## ❌ **What Doesn't Work:**

### **Automatic Renaming** ❌
The `AudioUploader` component (line 88) sends the **original filename**:

```javascript
body: JSON.stringify({
  fileName: selectedFile.name,  // ← Uses original name!
  fileData: base64Data,
  contentType: selectedFile.type,
  hymnId,
  collection,
}),
```

**Problem:** If you upload `audio.mp3`, it saves as `audio.mp3`, not `LIS_037_Master_The_Tempest_Is_Raging.mp3`

---

## 🔧 **The Fix Needed:**

### Change in `AudioUploader.js` (line 88):

**Before (Current):**
```javascript
fileName: selectedFile.name,  // ← Original name
```

**After (Fixed):**
```javascript
fileName: hymnId && collection 
  ? generateFileName(selectedFile.name)  // ← Auto-renamed!
  : selectedFile.name,  // ← Keep original if no hymn selected
```

### Add Helper Function:

```javascript
const generateFileName = (originalName) => {
  // If hymn is selected, auto-generate name
  if (!hymnId || !selectedHymnForAudio) {
    return originalName;
  }

  const collection = selectedHymnForAudio.collection.replace(/\s+/g, '_');
  const number = selectedHymnForAudio.number.toString().padStart(3, '0');
  const title = selectedHymnForAudio.title
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .replace(/\s+/g, '_');
  
  // Get file extension from original
  const ext = originalName.split('.').pop() || 'mp3';
  
  return `${collection}_${number}_${title}.${ext}`;
};
```

---

## 🎯 **Complete Solution:**

Let me update the `AudioUploader` to auto-rename files!

### Requirements:
1. ✅ If hymn is selected → Auto-rename to `COLLECTION_NUMBER_Title.mp3`
2. ✅ If no hymn → Keep original name
3. ✅ Show renamed filename in UI before upload
4. ✅ Preserve file extension (.mp3, .wav, etc.)

---

## 📊 **File Flow:**

### Current Flow:
```
User selects: audio.mp3
          ↓
Shows: audio.mp3
          ↓
Uploads as: audio.mp3  ❌ (Wrong!)
```

### Fixed Flow:
```
User selects: audio.mp3
          ↓
Detects hymn: LIS #37 "MASTER THE TEMPEST IS RAGING"
          ↓
Auto-renames: LIS_037_Master_The_Tempest_Is_Raging.mp3
          ↓
Shows: LIS_037_Master_The_Tempest_Is_Raging.mp3
          ↓
Uploads as: LIS_037_Master_The_Tempest_Is_Raging.mp3  ✅
```

---

## 🔍 **Current Code Structure:**

### 1. **HymnEditor.js** (Edit Hymn Modal)
- ✅ Auto-generates name when checking "Has Audio"
- ✅ Shows in "Audio File" text field

### 2. **index.js** (Audio Management Page)
- ✅ Shows suggested filename
- ✅ Has hymn selection dropdown
- ❌ Doesn't pass generated name to uploader

### 3. **AudioUploader.js** (Upload Component)
- ✅ Drag & drop
- ✅ Progress bar
- ❌ Uses original filename
- ❌ Doesn't auto-rename

### 4. **upload-audio.js** (API Route)
- ✅ Uploads to Cloudflare R2
- ✅ Updates database
- ❌ Accepts whatever filename it receives

---

## 📝 **Summary:**

### Working:
- ✅ Naming convention is defined
- ✅ Admin panel shows suggested name
- ✅ HymnEditor auto-generates name

### Not Working:
- ❌ AudioUploader doesn't auto-rename
- ❌ You have to manually rename files before upload
- ❌ Or upload and manually edit in database

---

## 🚀 **Next Step:**

**Fix the AudioUploader to auto-rename files based on selected hymn!**

This will make the workflow seamless:
1. Select hymn
2. Drop audio file (any name)
3. **Automatically renames**
4. Upload
5. Done! ✅

---

**Would you like me to implement the auto-rename fix?** 🔧


