# Cloudflare R2 Upload Guide for Admin Panel

## 📚 Overview

The admin panel now supports direct audio file uploads to Cloudflare R2 storage. This eliminates the need for command-line scripts and provides a beautiful drag-and-drop interface.

## 🎯 Features

- ✅ **Drag-and-drop file upload**
- ✅ **Direct Cloudflare R2 integration** (NOT AWS!)
- ✅ **Automatic hymn linking** - Select a hymn and the audio URL is automatically updated
- ✅ **Progress tracking** - Visual progress bar during upload
- ✅ **File validation** - Only audio files up to 50MB
- ✅ **Error handling** - Clear error messages if upload fails
- ✅ **Success feedback** - Visual confirmation when upload completes

## 🔧 Setup Instructions

### Step 1: Get Cloudflare R2 Credentials

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to **R2 Object Storage**
3. Click on your bucket (`cfl-hymnal-audio`)
4. Go to **Settings** → **R2 API Tokens**
5. Click **Create API Token**
6. Give it a name: `CFL Hymnal Admin Upload`
7. Permissions: **Object Read & Write**
8. Copy the following:
   - **Access Key ID**
   - **Secret Access Key**
   - **Account ID** (from the dashboard sidebar)

### Step 2: Configure Environment Variables

Create a `.env.local` file in the `admin-panel` directory:

```bash
# Supabase (you already have these)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key

# Cloudflare R2 (add these new ones)
CLOUDFLARE_ACCOUNT_ID=your_account_id_here
CLOUDFLARE_ACCESS_KEY_ID=your_r2_access_key_id
CLOUDFLARE_SECRET_ACCESS_KEY=your_r2_secret_access_key
CLOUDFLARE_R2_BUCKET=cfl-hymnal-audio
CLOUDFLARE_CUSTOM_DOMAIN=https://audio.cflhymnal.com
```

### Step 3: Restart the Dev Server

```bash
cd admin-panel
npm run dev
```

## 📖 How to Use

### Uploading Audio Files

1. **Navigate to Audio Page**
   - Click **"Audios"** in the left sidebar

2. **Click "Upload to Cloudflare R2"**
   - Click the first card in the "Audio Actions" section

3. **Select a Hymn (Optional)**
   - Choose from the dropdown to automatically link audio to a hymn
   - If selected, the audio URL will be auto-updated in the database
   - You'll see a suggested filename format

4. **Upload the File**
   - **Drag & drop** an audio file onto the upload area, OR
   - **Click** the upload area to browse for a file
   - Supported formats: MP3, WAV, OGG, M4A, etc.
   - Maximum size: 50MB

5. **Monitor Progress**
   - Watch the progress bar fill up
   - Wait for the green success message

6. **Done!**
   - The file is now on Cloudflare R2
   - If you selected a hymn, it's automatically linked

## 📝 File Naming Convention

For best organization, use this format:

```
COLLECTION_NUMBER_Title.mp3
```

**Examples:**
- `LIS_001_God_Is_Here.mp3`
- `TAB_045_Yesu_Kri_Wò.mp3`
- `OTHER_200_Amazing_Grace.mp3`

## 🌐 Understanding the Stack

### Important: This is NOT AWS!

Although we use the AWS SDK (`@aws-sdk/client-s3`), we're uploading to **Cloudflare R2**, not AWS S3. Here's why:

1. **Cloudflare R2 is S3-Compatible**
   - R2 uses the same API as AWS S3
   - We configure the endpoint to point to Cloudflare: `https://{accountId}.r2.cloudflarestorage.com`

2. **100% Cloudflare Storage**
   - Files are stored in Cloudflare's global network
   - **Zero egress fees** (free bandwidth!)
   - Faster delivery with Cloudflare's CDN

3. **Why AWS SDK?**
   - It's the industry-standard S3 protocol
   - R2 chose S3 compatibility for easy migration
   - Same commands, different destination!

### Upload Flow

```
User uploads file
     ↓
Admin Panel (Next.js)
     ↓
API Route (/api/upload-audio)
     ↓
R2Service (lib/r2Service.js)
     ↓
AWS SDK configured for R2 endpoint
     ↓
Cloudflare R2 Storage
     ↓
File accessible at: audio.cflhymnal.com/filename.mp3
```

## 🔒 Security

- API keys are **server-side only** (never exposed to browser)
- Upload API validates file types and sizes
- Authentication required to access admin panel
- All uploads logged in activity logs

## 🛠 Troubleshooting

### "Missing Cloudflare R2 credentials" Error

**Solution:** Make sure your `.env.local` file has all three R2 variables:
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_ACCESS_KEY_ID`
- `CLOUDFLARE_SECRET_ACCESS_KEY`

Then restart your dev server.

### Upload Fails with "Access Denied"

**Possible causes:**
1. **Wrong API token permissions** - Token must have "Object Read & Write"
2. **Wrong bucket name** - Check `CLOUDFLARE_R2_BUCKET` in `.env.local`
3. **Expired token** - Generate a new token from Cloudflare dashboard

### File Uploads But Doesn't Play in App

**Check:**
1. **Public Access** - Your R2 bucket must have public access enabled
2. **Custom Domain** - Make sure `CLOUDFLARE_CUSTOM_DOMAIN` is correct
3. **CORS** - R2 bucket should allow GET requests from your app domain

### "Failed to update hymn" (but upload succeeded)

This is a **non-critical error**. The file uploaded successfully to R2, but the database update failed. You can manually update the hymn:

1. Go to **Hymns** page
2. Find the hymn
3. Click **Edit**
4. Set `has_audio` to `true`
5. Set `audio_url` to the R2 URL

## 📊 Technical Details

### Dependencies

- `@aws-sdk/client-s3` - S3-compatible client
- `@aws-sdk/lib-storage` - Multipart upload support for large files

### API Endpoint

**File:** `admin-panel/pages/api/upload-audio.js`

**Method:** POST

**Request Body:**
```json
{
  "fileName": "LIS_001_God_Is_Here.mp3",
  "fileData": "base64_encoded_file_data",
  "contentType": "audio/mpeg",
  "hymnId": 123,
  "collection": "LIS"
}
```

**Response:**
```json
{
  "success": true,
  "url": "https://audio.cflhymnal.com/LIS_001_God_Is_Here.mp3",
  "fileName": "LIS_001_God_Is_Here.mp3"
}
```

## 🚀 Future Enhancements

- [ ] Bulk audio upload (multiple files at once)
- [ ] Audio file preview before upload
- [ ] Edit/replace existing audio files
- [ ] Audio transcoding (convert to different formats)
- [ ] Automatic thumbnail generation
- [ ] Usage analytics (plays, downloads, etc.)

---

**Need help?** Check the main `PRODUCTION_SETUP_GUIDE.md` or contact support.

