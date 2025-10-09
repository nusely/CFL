-- Simple theme normalization - handles TEXT column properly
-- First, let's see what we're working with
SELECT 
  themes,
  COUNT(*) as hymn_count
FROM hymns 
WHERE themes IS NOT NULL 
  AND themes::text != '' 
  AND themes::text != '""'
GROUP BY themes
ORDER BY hymn_count DESC
LIMIT 10;

-- Create a simple normalization function
CREATE OR REPLACE FUNCTION normalize_theme_simple(theme_input TEXT[])
RETURNS TEXT[] AS $$
DECLARE
  themes_list TEXT[];
  single_theme TEXT;
  normalized_themes TEXT[] := '{}';
BEGIN
  -- Handle empty or null input
  IF theme_input IS NULL OR array_length(theme_input, 1) IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Process each theme in the array
  themes_list := theme_input;
  
  -- Process each theme
  FOREACH single_theme IN ARRAY themes_list
  LOOP
    single_theme := LOWER(TRIM(single_theme));
    
    -- Map to database categories
    CASE 
      -- Worship
      WHEN single_theme IN ('worship', 'praise', 'adoration', 'glory', 'exaltation', 'rejoicing') THEN
        normalized_themes := array_append(normalized_themes, 'worship');
      
      -- Prayer
      WHEN single_theme IN ('prayer', 'devotion', 'seeking god', 'consecration') THEN
        normalized_themes := array_append(normalized_themes, 'prayer');
      
      -- Salvation
      WHEN single_theme IN ('salvation', 'redemption') THEN
        normalized_themes := array_append(normalized_themes, 'salvation');
      
      -- Atonement
      WHEN single_theme IN ('atonement') THEN
        normalized_themes := array_append(normalized_themes, 'atonement');
      
      -- Forgiveness
      WHEN single_theme IN ('forgiveness', 'pardon') THEN
        normalized_themes := array_append(normalized_themes, 'forgiveness');
      
      -- Faith
      WHEN single_theme IN ('faith', 'trust', 'assurance', 'hope', 'confidence') THEN
        normalized_themes := array_append(normalized_themes, 'faith');
      
      -- Love
      WHEN single_theme IN ('love') THEN
        normalized_themes := array_append(normalized_themes, 'love');
      
      -- Grace
      WHEN single_theme IN ('grace', 'mercy') THEN
        normalized_themes := array_append(normalized_themes, 'grace');
      
      -- Holy Spirit
      WHEN single_theme IN ('holy spirit', 'holy_spirit', 'pentecost') THEN
        normalized_themes := array_append(normalized_themes, 'holy_spirit');
      
      -- Mission
      WHEN single_theme IN ('mission', 'evangelism', 'service', 'testimony') THEN
        normalized_themes := array_append(normalized_themes, 'mission');
      
      -- Church
      WHEN single_theme IN ('church', 'fellowship', 'unity') THEN
        normalized_themes := array_append(normalized_themes, 'church');
      
      -- Joy
      WHEN single_theme IN ('joy') THEN
        normalized_themes := array_append(normalized_themes, 'joy');
      
      -- Thanksgiving
      WHEN single_theme IN ('thanksgiving', 'blessing') THEN
        normalized_themes := array_append(normalized_themes, 'thanksgiving');
      
      -- Christmas
      WHEN single_theme IN ('christmas', 'jesus birth', 'incarnation') THEN
        normalized_themes := array_append(normalized_themes, 'christmas');
      
      -- Easter
      WHEN single_theme IN ('easter', 'resurrection') THEN
        normalized_themes := array_append(normalized_themes, 'easter');
      
      -- Other database themes
      WHEN single_theme IN ('guidance', 'light', 'pilgrimage') THEN
        normalized_themes := array_append(normalized_themes, 'guidance');
      WHEN single_theme IN ('comfort') THEN
        normalized_themes := array_append(normalized_themes, 'comfort');
      WHEN single_theme IN ('baptism') THEN
        normalized_themes := array_append(normalized_themes, 'baptism');
      WHEN single_theme IN ('communion') THEN
        normalized_themes := array_append(normalized_themes, 'communion');
      WHEN single_theme IN ('morning') THEN
        normalized_themes := array_append(normalized_themes, 'morning');
      WHEN single_theme IN ('evening') THEN
        normalized_themes := array_append(normalized_themes, 'evening');
      WHEN single_theme IN ('children') THEN
        normalized_themes := array_append(normalized_themes, 'children');
      WHEN single_theme IN ('youth') THEN
        normalized_themes := array_append(normalized_themes, 'youth');
      WHEN single_theme IN ('marriage') THEN
        normalized_themes := array_append(normalized_themes, 'marriage');
      WHEN single_theme IN ('funeral') THEN
        normalized_themes := array_append(normalized_themes, 'funeral');
      ELSE
        -- Skip unknown themes - don't add them to the result
        NULL;
    END CASE;
  END LOOP;
  
  -- Remove duplicates and return
  normalized_themes := array(SELECT DISTINCT unnest(normalized_themes));
  
  RETURN normalized_themes;
END;
$$ LANGUAGE plpgsql;

-- Test the function
SELECT 
  id,
  title,
  themes as original,
  normalize_theme_simple(themes) as normalized
FROM hymns 
WHERE themes IS NOT NULL 
  AND array_length(themes, 1) > 0
LIMIT 10;

-- Update themes only if test looks good
UPDATE hymns 
SET themes = normalize_theme_simple(themes)
WHERE themes IS NOT NULL 
  AND array_length(themes, 1) > 0;

-- Show results after update
SELECT 
  themes,
  COUNT(*) as hymn_count
FROM hymns 
WHERE themes IS NOT NULL 
  AND array_length(themes, 1) > 0
GROUP BY themes
ORDER BY hymn_count DESC;

-- Clean up
DROP FUNCTION normalize_theme_simple(TEXT[]);
