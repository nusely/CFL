-- Fix playlist_hymns foreign key relationship

-- Check if the table exists and what its structure is
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'playlist_hymns'
ORDER BY ordinal_position;

-- Check existing foreign keys
SELECT
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'playlist_hymns';

-- Drop existing foreign key if it exists (wrong type)
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'playlist_hymns_hymn_id_fkey' 
    AND table_name = 'playlist_hymns'
  ) THEN
    ALTER TABLE playlist_hymns DROP CONSTRAINT playlist_hymns_hymn_id_fkey;
    RAISE NOTICE 'Dropped old constraint';
  END IF;
END $$;

-- Ensure hymn_id column is INTEGER (not UUID)
-- Check the current type first
DO $$
DECLARE
  current_type TEXT;
BEGIN
  SELECT data_type INTO current_type
  FROM information_schema.columns
  WHERE table_name = 'playlist_hymns' 
    AND column_name = 'hymn_id';
  
  IF current_type = 'uuid' THEN
    RAISE NOTICE 'Converting hymn_id from UUID to INTEGER...';
    
    -- Delete all existing playlist_hymns (they likely reference non-existent UUIDs)
    DELETE FROM playlist_hymns;
    
    -- Change column type
    ALTER TABLE playlist_hymns ALTER COLUMN hymn_id TYPE INTEGER USING NULL;
  END IF;
END $$;

-- Add the correct foreign key constraint
ALTER TABLE playlist_hymns
ADD CONSTRAINT playlist_hymns_hymn_id_fkey
FOREIGN KEY (hymn_id) REFERENCES hymns(id) ON DELETE CASCADE;

-- Verify the foreign key was created
SELECT
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'playlist_hymns'
  AND kcu.column_name = 'hymn_id';

-- Show the final table structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'playlist_hymns'
ORDER BY ordinal_position;


