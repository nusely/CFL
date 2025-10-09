-- Add featured column to hymns table
ALTER TABLE hymns ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT FALSE;

-- Create index for better performance when filtering featured hymns
CREATE INDEX IF NOT EXISTS idx_hymns_featured ON hymns(featured);

-- Show sample of hymns with featured status
SELECT id, title, collection, featured FROM hymns LIMIT 10;


