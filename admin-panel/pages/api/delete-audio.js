import { R2Service } from '../../lib/r2Service';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { fileName } = req.body;

    if (!fileName) {
      return res.status(400).json({ error: 'Missing fileName' });
    }

    console.log(`🗑️ Deleting ${fileName} from Cloudflare R2...`);

    // Delete from R2
    const deleteResult = await R2Service.deleteFile(fileName);

    if (!deleteResult.success) {
      return res.status(500).json({ error: deleteResult.error });
    }

    console.log(`✅ Successfully deleted ${fileName} from R2`);

    return res.status(200).json({
      success: true,
      message: 'File deleted successfully from Cloudflare R2',
      fileName,
    });
  } catch (error) {
    console.error('Delete error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to delete file',
    });
  }
}


