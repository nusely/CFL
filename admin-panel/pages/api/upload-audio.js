import { R2Service } from '../../lib/r2Service';
import { supabase } from '../../lib/supabase';

// Disable body parser to handle file uploads
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '50mb', // Allow up to 50MB files
    },
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get the base64 encoded file from the request
    const { 
      fileName, 
      fileData, 
      contentType, 
      hymnId, 
      collection, 
      audioType = 'primary', 
      audioOrder = 1,
      audioLabel = 'Original',
      isReplacement = false
    } = req.body;

    if (!fileName || !fileData) {
      return res.status(400).json({ error: 'Missing fileName or fileData' });
    }

    // Convert base64 to buffer
    const base64Data = fileData.split(',')[1] || fileData;
    const fileBuffer = Buffer.from(base64Data, 'base64');

    console.log(`📤 Uploading ${fileName} (${fileBuffer.length} bytes) as ${audioType} audio to Cloudflare R2...`);

    // Upload to R2
    const uploadResult = await R2Service.uploadFile(fileBuffer, fileName, contentType || 'audio/mpeg');

    if (!uploadResult.success) {
      return res.status(500).json({ error: uploadResult.error });
    }

    console.log(`✅ File uploaded to R2: ${uploadResult.url}`);

    // Verify the file is actually accessible (prevent 404 errors later)
    console.log(`🔍 Verifying file accessibility...`);
    try {
      const verifyResponse = await fetch(uploadResult.url, { 
        method: 'HEAD',
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });
      
      if (!verifyResponse.ok) {
        console.error(`❌ File verification failed: ${verifyResponse.status} ${verifyResponse.statusText}`);
        return res.status(500).json({ 
          error: 'File upload verification failed',
          details: `File was uploaded but is not accessible (HTTP ${verifyResponse.status}). Please try again.`,
          url: uploadResult.url
        });
      }
      
      console.log(`✅ File verification successful - file is accessible`);
    } catch (verifyError) {
      console.error(`❌ File verification error:`, verifyError.message);
      return res.status(500).json({ 
        error: 'File upload verification failed',
        details: `Could not verify file accessibility: ${verifyError.message}. The file may not have uploaded correctly.`,
        url: uploadResult.url
      });
    }

    // If hymnId is provided, save to hymn_audio_files table
    if (hymnId) {
      try {
        // Insert into hymn_audio_files table
        const { data: audioData, error: audioError } = await supabase
          .from('hymn_audio_files')
          .upsert({
            hymn_id: hymnId,
            audio_type: audioType,
            audio_order: audioOrder,
            audio_file: fileName,
            audio_url: uploadResult.url,
            audio_label: audioLabel,
            file_size: fileBuffer.length,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'hymn_id,audio_order',
            ignoreDuplicates: false
          })
          .select()
          .single();

        if (audioError) {
          console.error('Failed to save audio record:', audioError);
          throw audioError;
        }

        console.log(`✅ Saved audio record to database (ID: ${audioData?.id})`);

        // Also update hymns table for backward compatibility
        const { error: hymnError } = await supabase
          .from('hymns')
          .update({
            has_audio: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', hymnId);

        if (hymnError) {
          console.warn('Failed to update hymn has_audio flag:', hymnError);
        }

      } catch (dbError) {
        console.error('Database error:', dbError);
        // Return error since database update is critical
        return res.status(500).json({
          error: 'File uploaded to R2 but failed to save to database',
          details: dbError.message
        });
      }
    }

    return res.status(200).json({
      success: true,
      url: uploadResult.url,
      fileName: uploadResult.fileName,
      audioType,
      audioOrder,
      audioLabel,
      message: `${audioType === 'primary' ? 'Primary' : 'Secondary'} audio uploaded successfully`,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to upload file',
    });
  }
}

