-- Check OTHERS #471 "A Charge to Keep I Have" audio files
-- Date: October 9, 2025

-- 1. Find the hymn
SELECT 
  id,
  collection,
  number,
  title,
  has_audio,
  audio_file,
  audio_url
FROM hymns 
WHERE collection = 'OTHERS' AND number = '471';

-- 2. Check all audio files for this hymn
SELECT 
  haf.id,
  haf.hymn_id,
  haf.audio_type,
  haf.audio_order,
  haf.audio_label,
  haf.audio_file,
  haf.audio_url,
  haf.is_active,
  haf.created_at,
  h.title as hymn_title
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'OTHERS' AND h.number = '471'
ORDER BY haf.audio_order;

-- 3. Check if there's a primary audio
SELECT 
  COUNT(*) as total_audio_files,
  SUM(CASE WHEN audio_type = 'primary' THEN 1 ELSE 0 END) as primary_count,
  SUM(CASE WHEN audio_type = 'secondary' THEN 1 ELSE 0 END) as secondary_count
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'OTHERS' 
  AND h.number = '471'
  AND haf.is_active = true;

-- 4. Check what the URLs are
SELECT 
  audio_type,
  audio_file,
  audio_url,
  CASE 
    WHEN audio_url LIKE '%OTHERS_471%' THEN '✅ Correct format'
    ELSE '❌ Wrong format'
  END as url_format
FROM hymn_audio_files haf
JOIN hymns h ON h.id = haf.hymn_id
WHERE h.collection = 'OTHERS' AND h.number = '471';


