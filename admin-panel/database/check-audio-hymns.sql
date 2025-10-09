-- Check which hymns have audio and what the field values are
-- This will help debug why audio hymns aren't showing

-- 1. Check table structure for audio-related columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'hymns' 
  AND (column_name LIKE '%audio%' OR column_name = 'has_audio')
ORDER BY ordinal_position;

-- 2. Count total hymns
SELECT 
  'Total Hymns' as description,
  COUNT(*) as count
FROM hymns;

-- 3. Count hymns with has_audio = true
SELECT 
  'Hymns with has_audio = true' as description,
  COUNT(*) as count
FROM hymns
WHERE has_audio = true;

-- 4. Count hymns with audio_url populated
SELECT 
  'Hymns with audio_url' as description,
  COUNT(*) as count
FROM hymns
WHERE audio_url IS NOT NULL AND audio_url != '';

-- 5. Count hymns with audio_file populated
SELECT 
  'Hymns with audio_file' as description,
  COUNT(*) as count
FROM hymns
WHERE audio_file IS NOT NULL AND audio_file != '';

-- 6. Show all hymns that have audio (detailed view)
SELECT 
  id,
  number,
  title,
  collection,
  has_audio,
  audio_file,
  audio_url,
  created_at,
  updated_at
FROM hymns
WHERE has_audio = true
   OR audio_url IS NOT NULL
   OR audio_file IS NOT NULL
ORDER BY collection, CAST(number AS INTEGER);

-- 7. Show sample of hymns without audio (to compare structure)
SELECT 
  id,
  number,
  title,
  collection,
  has_audio,
  audio_file,
  audio_url
FROM hymns
WHERE (has_audio = false OR has_audio IS NULL)
  AND (audio_url IS NULL OR audio_url = '')
  AND (audio_file IS NULL OR audio_file = '')
LIMIT 5;

-- 8. Check for any inconsistencies (has_audio=true but no audio_url/audio_file)
SELECT 
  'Inconsistencies: has_audio=true but no file/url' as description,
  COUNT(*) as count
FROM hymns
WHERE has_audio = true
  AND (audio_url IS NULL OR audio_url = '')
  AND (audio_file IS NULL OR audio_file = '');


