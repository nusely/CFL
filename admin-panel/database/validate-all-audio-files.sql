-- Validate All Audio Files
-- Check which audio files in the database actually exist in Cloudflare R2
-- Date: October 9, 2025

-- 1. Get all active audio files
DO $$
BEGIN
  RAISE NOTICE '=== Checking All Active Audio Files ===';
END $$;

SELECT 
  haf.id,
  h.collection,
  h.number,
  h.title,
  haf.audio_type,
  haf.audio_file,
  haf.audio_url,
  haf.created_at
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE haf.is_active = true
ORDER BY h.collection, CAST(h.number AS INTEGER), haf.audio_order;

-- 2. Count by type
SELECT 
  audio_type,
  COUNT(*) as total_count,
  COUNT(DISTINCT hymn_id) as unique_hymns
FROM hymn_audio_files
WHERE is_active = true
GROUP BY audio_type
ORDER BY audio_type;

-- 3. Find hymns with only secondary audio (no primary)
-- These may have 404 errors!
DO $$
BEGIN
  RAISE NOTICE '=== Hymns with Secondary Audio but NO Primary ===';
  RAISE NOTICE '   (These may cause 404 errors!)';
END $$;

SELECT 
  h.id,
  h.collection,
  h.number,
  h.title,
  COUNT(haf.id) as audio_count,
  STRING_AGG(haf.audio_type, ', ' ORDER BY haf.audio_order) as audio_types
FROM hymns h
JOIN hymn_audio_files haf ON haf.hymn_id = h.id
WHERE haf.is_active = true
GROUP BY h.id, h.collection, h.number, h.title
HAVING NOT EXISTS (
  SELECT 1 
  FROM hymn_audio_files haf2 
  WHERE haf2.hymn_id = h.id 
    AND haf2.audio_type = 'primary' 
    AND haf2.is_active = true
)
AND COUNT(haf.id) > 0
ORDER BY h.collection, CAST(h.number AS INTEGER);

-- 4. Find potential duplicate audio files
DO $$
BEGIN
  RAISE NOTICE '=== Potential Duplicate Audio Files ===';
END $$;

SELECT 
  h.collection,
  h.number,
  h.title,
  haf.audio_type,
  COUNT(*) as duplicate_count
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE haf.is_active = true
GROUP BY h.id, h.collection, h.number, h.title, haf.audio_type
HAVING COUNT(*) > 1
ORDER BY h.collection, CAST(h.number AS INTEGER);

-- 5. Summary statistics
DO $$
DECLARE
  total_hymns INTEGER;
  hymns_with_audio INTEGER;
  total_audio_files INTEGER;
  primary_count INTEGER;
  secondary_count INTEGER;
  orphaned_secondary INTEGER;
BEGIN
  -- Total hymns
  SELECT COUNT(*) INTO total_hymns FROM hymns;
  
  -- Hymns with audio
  SELECT COUNT(DISTINCT hymn_id) INTO hymns_with_audio 
  FROM hymn_audio_files 
  WHERE is_active = true;
  
  -- Total audio files
  SELECT COUNT(*) INTO total_audio_files 
  FROM hymn_audio_files 
  WHERE is_active = true;
  
  -- Primary audio count
  SELECT COUNT(*) INTO primary_count 
  FROM hymn_audio_files 
  WHERE is_active = true AND audio_type = 'primary';
  
  -- Secondary audio count
  SELECT COUNT(*) INTO secondary_count 
  FROM hymn_audio_files 
  WHERE is_active = true AND audio_type = 'secondary';
  
  -- Orphaned secondary (no primary)
  SELECT COUNT(DISTINCT hymn_id) INTO orphaned_secondary
  FROM hymn_audio_files haf1
  WHERE haf1.is_active = true 
    AND haf1.audio_type = 'secondary'
    AND NOT EXISTS (
      SELECT 1 FROM hymn_audio_files haf2 
      WHERE haf2.hymn_id = haf1.hymn_id 
        AND haf2.audio_type = 'primary' 
        AND haf2.is_active = true
    );
  
  RAISE NOTICE '';
  RAISE NOTICE '=== SUMMARY ===';
  RAISE NOTICE 'Total Hymns: %', total_hymns;
  RAISE NOTICE 'Hymns with Audio: %', hymns_with_audio;
  RAISE NOTICE 'Total Audio Files: %', total_audio_files;
  RAISE NOTICE '  - Primary: %', primary_count;
  RAISE NOTICE '  - Secondary: %', secondary_count;
  RAISE NOTICE '';
  RAISE NOTICE '⚠️ Potential Issues:';
  RAISE NOTICE 'Hymns with Secondary but NO Primary: %', orphaned_secondary;
  
  IF orphaned_secondary > 0 THEN
    RAISE NOTICE '  ↳ These may cause 404 errors! Run fix script for each.';
  ELSE
    RAISE NOTICE '  ↳ ✅ All hymns with secondary audio also have primary!';
  END IF;
END $$;


