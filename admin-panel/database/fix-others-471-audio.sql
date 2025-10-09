-- Fix OTHERS #471 "A Charge to Keep I Have" audio issues
-- Date: October 9, 2025
-- Issue: Primary audio 404 error, but secondary audio works

-- Step 1: Check current state
DO $$
BEGIN
  RAISE NOTICE '=== Checking OTHERS #471 Audio Files ===';
END $$;

SELECT 
  haf.id,
  haf.audio_type,
  haf.audio_order,
  haf.audio_file,
  haf.audio_url,
  haf.is_active
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'OTHERS' AND h.number = '471'
ORDER BY haf.audio_order;

-- Step 2: Delete the broken primary audio entry
-- (The one that causes 404 error)
DO $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM hymn_audio_files
  WHERE id IN (
    SELECT haf.id 
    FROM hymn_audio_files haf
    JOIN hymns h ON h.id = haf.hymn_id
    WHERE h.collection = 'OTHERS' 
      AND h.number = '471'
      AND haf.audio_type = 'primary'
  );
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  IF deleted_count > 0 THEN
    RAISE NOTICE '✅ Deleted % broken primary audio entry for OTHERS #471', deleted_count;
  ELSE
    RAISE NOTICE 'ℹ️ No primary audio found to delete for OTHERS #471';
  END IF;
END $$;

-- Step 3: Verify the fix
DO $$
BEGIN
  RAISE NOTICE '=== After Fix - Remaining Audio Files ===';
END $$;

SELECT 
  haf.id,
  haf.audio_type,
  haf.audio_order,
  haf.audio_file,
  haf.audio_url,
  haf.is_active,
  CASE 
    WHEN haf.audio_url LIKE '%SEC1%' THEN '✅ Secondary audio (working)'
    WHEN haf.audio_url LIKE '%SEC%' THEN '✅ Secondary audio (working)'
    ELSE '⚠️ Check if this file exists in R2'
  END as status
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'OTHERS' AND h.number = '471'
ORDER BY haf.audio_order;

-- Step 4: Final verification
DO $$
DECLARE
  audio_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO audio_count
  FROM hymn_audio_files haf
  JOIN hymns h ON h.id = haf.hymn_id
  WHERE h.collection = 'OTHERS' 
    AND h.number = '471'
    AND haf.is_active = true;
  
  IF audio_count = 0 THEN
    RAISE NOTICE '⚠️ WARNING: No audio files remaining for OTHERS #471!';
    RAISE NOTICE '   You need to upload a primary audio file.';
  ELSIF audio_count = 1 THEN
    RAISE NOTICE '✅ SUCCESS: 1 audio file remains (likely SEC1)';
    RAISE NOTICE '   App will use this as the default audio.';
  ELSE
    RAISE NOTICE '✅ SUCCESS: % audio files remain', audio_count;
  END IF;
END $$;

-- Optional: If you want to promote SEC1 to primary
-- (Uncomment if you want SEC1 to become the primary audio)
/*
UPDATE hymn_audio_files haf
SET 
  audio_type = 'primary',
  audio_order = 1,
  audio_label = 'Original'
FROM hymns h
WHERE h.id = haf.hymn_id
  AND h.collection = 'OTHERS'
  AND h.number = '471'
  AND haf.audio_type = 'secondary';

RAISE NOTICE '✅ Promoted SEC1 to primary audio';
*/

