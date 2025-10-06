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
    const { fileName, fileData, contentType, hymnId, collection } = req.body;

    if (!fileName || !fileData) {
      return res.status(400).json({ error: 'Missing fileName or fileData' });
    }

    // Convert base64 to buffer
    const base64Data = fileData.split(',')[1] || fileData;
    const fileBuffer = Buffer.from(base64Data, 'base64');

    console.log(`Uploading ${fileName} (${fileBuffer.length} bytes) to Cloudflare R2...`);

    // Upload to R2
    const uploadResult = await R2Service.uploadFile(fileBuffer, fileName, contentType || 'audio/mpeg');

    if (!uploadResult.success) {
      return res.status(500).json({ error: uploadResult.error });
    }

    // If hymnId is provided, update the hymn in Supabase
    if (hymnId && collection) {
      try {
        const { error: updateError } = await supabase
          .from('hymns')
          .update({
            has_audio: true,
            audio_file: fileName,
            audio_url: uploadResult.url,
            updated_at: new Date().toISOString(),
          })
          .eq('id', hymnId)
          .eq('collection', collection);

        if (updateError) {
          console.error('Failed to update hymn:', updateError);
          // Don't fail the entire request if database update fails
        }
      } catch (dbError) {
        console.error('Database update error:', dbError);
      }
    }

    return res.status(200).json({
      success: true,
      url: uploadResult.url,
      fileName: uploadResult.fileName,
      message: 'File uploaded successfully to Cloudflare R2',
    });
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to upload file',
    });
  }
}

