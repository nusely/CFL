-- Fix LIS #37 "Master, The Tempest Is Raging" audio issues
-- Date: October 9, 2025
-- Issue: Audio errors, need to delete and re-upload

-- Step 1: Check current state
DO $$
BEGIN
  RAISE NOTICE '=== Checking LIS #37 Audio Files ===';
END $$;

SELECT 
  h.id as hymn_id,
  h.title,
  h.has_audio,
  h.audio_file,
  h.audio_url
FROM hymns h
WHERE h.collection = 'LIS' AND h.number = '37';

SELECT 
  haf.id,
  haf.audio_type,
  haf.audio_order,
  haf.audio_file,
  haf.audio_url,
  haf.is_active,
  haf.created_at
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'LIS' AND h.number = '37'
ORDER BY haf.audio_order;

-- Step 2: Delete ALL audio files for LIS #37
DO $$
DECLARE
  deleted_count INTEGER;
  hymn_record RECORD;
BEGIN
  -- Get the hymn ID
  SELECT id, title INTO hymn_record
  FROM hymns 
  WHERE collection = 'LIS' AND number = '37';
  
  IF hymn_record.id IS NULL THEN
    RAISE NOTICE '⚠️ LIS #37 not found in database!';
    RETURN;
  END IF;
  
  RAISE NOTICE 'Found hymn: % (ID: %)', hymn_record.title, hymn_record.id;
  
  -- Delete all audio files from hymn_audio_files table
  DELETE FROM hymn_audio_files
  WHERE hymn_id = hymn_record.id;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  IF deleted_count > 0 THEN
    RAISE NOTICE '✅ Deleted % audio file(s) for LIS #37', deleted_count;
  ELSE
    RAISE NOTICE 'ℹ️ No audio files found in hymn_audio_files table';
  END IF;
  
  -- Clear audio flags in hymns table
  UPDATE hymns
  SET 
    has_audio = false,
    audio_file = NULL,
    audio_url = NULL,
    updated_at = NOW()
  WHERE id = hymn_record.id;
  
  RAISE NOTICE '✅ Cleared audio flags in hymns table';
  
END $$;

-- Step 3: Verify cleanup
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '=== After Cleanup ===';
END $$;

SELECT 
  h.id as hymn_id,
  h.title,
  h.has_audio,
  h.audio_file,
  h.audio_url,
  CASE 
    WHEN h.has_audio = false AND h.audio_file IS NULL AND h.audio_url IS NULL 
    THEN '✅ Ready for upload'
    ELSE '⚠️ Still has audio references'
  END as status
FROM hymns h
WHERE h.collection = 'LIS' AND h.number = '37';

SELECT 
  COUNT(*) as remaining_audio_files
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'LIS' AND h.number = '37';

-- Step 4: Final message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '=== ✅ LIS #37 Cleaned Up ===';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Next Steps:';
  RAISE NOTICE '1. Go to Admin Panel → Audio Management';
  RAISE NOTICE '2. Click "Upload Audio"';
  RAISE NOTICE '3. Search for "LIS #37" or "Master, The Tempest Is Raging"';
  RAISE NOTICE '4. Upload PRIMARY audio first';
  RAISE NOTICE '5. Then upload any secondary versions (SEC1, SEC2, etc.)';
  RAISE NOTICE '';
  RAISE NOTICE '🛡️ The new upload verification will ensure the file works!';
END $$;

