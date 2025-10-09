-- ============================================================
-- UPDATE USER INTERACTIONS FOR MULTI-AUDIO TRACKING
-- ============================================================
-- Adds audio_file_id to track which specific audio was played
-- Date: October 9, 2025
-- ============================================================

DO $$ 
BEGIN
    -- Add audio_file_id column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_hymn_interactions' 
          AND column_name = 'audio_file_id'
    ) THEN
        ALTER TABLE public.user_hymn_interactions 
        ADD COLUMN audio_file_id INTEGER REFERENCES public.hymn_audio_files(id) ON DELETE SET NULL;
        
        RAISE NOTICE '✅ Added audio_file_id column to user_hymn_interactions';
    ELSE
        RAISE NOTICE 'ℹ️ audio_file_id column already exists';
    END IF;

    -- Create index for performance
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE tablename = 'user_hymn_interactions' 
          AND indexname = 'idx_user_hymn_interactions_audio_file_id'
    ) THEN
        CREATE INDEX idx_user_hymn_interactions_audio_file_id 
        ON public.user_hymn_interactions(audio_file_id);
        
        RAISE NOTICE '✅ Created index on audio_file_id';
    ELSE
        RAISE NOTICE 'ℹ️ Index on audio_file_id already exists';
    END IF;

END $$;

-- ============================================================
-- CREATE VIEW FOR AUDIO-SPECIFIC ANALYTICS
-- ============================================================

CREATE OR REPLACE VIEW audio_file_analytics AS
SELECT 
    haf.id AS audio_file_id,
    haf.hymn_id,
    h.collection,
    h.number,
    h.title,
    haf.audio_type,
    haf.audio_order,
    haf.audio_label,
    haf.audio_file,
    COUNT(DISTINCT uhi.user_id) AS unique_listeners,
    COUNT(CASE WHEN uhi.action_type = 'play' THEN 1 END) AS total_plays,
    COUNT(CASE WHEN uhi.action_type = 'download' THEN 1 END) AS total_downloads,
    COUNT(CASE WHEN uhi.action_type = 'favorite' THEN 1 END) AS total_favorites,
    MAX(uhi.created_at) AS last_played,
    MIN(uhi.created_at) AS first_played
FROM public.hymn_audio_files haf
LEFT JOIN public.hymns h ON haf.hymn_id = h.id
LEFT JOIN public.user_hymn_interactions uhi ON haf.id = uhi.audio_file_id
WHERE haf.is_active = true
GROUP BY 
    haf.id, 
    haf.hymn_id, 
    h.collection, 
    h.number, 
    h.title, 
    haf.audio_type, 
    haf.audio_order, 
    haf.audio_label, 
    haf.audio_file;

-- Grant permissions
GRANT SELECT ON audio_file_analytics TO anon, authenticated;

-- ============================================================
-- CREATE VIEW FOR HYMN-LEVEL ANALYTICS (AGGREGATED)
-- ============================================================

CREATE OR REPLACE VIEW hymn_audio_analytics AS
SELECT 
    h.id AS hymn_id,
    h.collection,
    h.number,
    h.title,
    COUNT(DISTINCT haf.id) AS total_audio_files,
    COUNT(DISTINCT CASE WHEN haf.audio_type = 'primary' THEN haf.id END) AS primary_audio_count,
    COUNT(DISTINCT CASE WHEN haf.audio_type = 'secondary' THEN haf.id END) AS secondary_audio_count,
    COUNT(DISTINCT uhi.user_id) AS unique_listeners,
    COUNT(CASE WHEN uhi.action_type = 'play' THEN 1 END) AS total_plays,
    COUNT(CASE WHEN uhi.action_type = 'download' THEN 1 END) AS total_downloads,
    MAX(uhi.created_at) AS last_interaction,
    -- Primary audio stats
    (
        SELECT COUNT(*) 
        FROM user_hymn_interactions uhi2
        JOIN hymn_audio_files haf2 ON uhi2.audio_file_id = haf2.id
        WHERE haf2.hymn_id = h.id 
          AND haf2.audio_type = 'primary'
          AND uhi2.action_type = 'play'
    ) AS primary_audio_plays,
    -- Secondary audio stats
    (
        SELECT COUNT(*) 
        FROM user_hymn_interactions uhi2
        JOIN hymn_audio_files haf2 ON uhi2.audio_file_id = haf2.id
        WHERE haf2.hymn_id = h.id 
          AND haf2.audio_type = 'secondary'
          AND uhi2.action_type = 'play'
    ) AS secondary_audio_plays
FROM public.hymns h
LEFT JOIN public.hymn_audio_files haf ON h.id = haf.hymn_id AND haf.is_active = true
LEFT JOIN public.user_hymn_interactions uhi ON haf.id = uhi.audio_file_id
GROUP BY h.id, h.collection, h.number, h.title;

-- Grant permissions
GRANT SELECT ON hymn_audio_analytics TO anon, authenticated;

-- ============================================================
-- VERIFICATION
-- ============================================================

DO $$ 
BEGIN
    RAISE NOTICE '============================================================';
    RAISE NOTICE '✅ MULTI-AUDIO ANALYTICS UPDATE COMPLETE!';
    RAISE NOTICE '============================================================';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Updates Applied:';
    RAISE NOTICE '   1. Added audio_file_id to user_hymn_interactions';
    RAISE NOTICE '   2. Created index for performance';
    RAISE NOTICE '   3. Created audio_file_analytics view';
    RAISE NOTICE '   4. Created hymn_audio_analytics view';
    RAISE NOTICE '';
    RAISE NOTICE '🎵 Tracking Now Includes:';
    RAISE NOTICE '   - Which specific audio file was played';
    RAISE NOTICE '   - Primary vs Secondary audio plays';
    RAISE NOTICE '   - Per-audio-file statistics';
    RAISE NOTICE '   - Hymn-level aggregated statistics';
    RAISE NOTICE '';
    RAISE NOTICE '============================================================';
END $$;

-- Show sample queries
SELECT 
    'Audio File Stats' AS report_type,
    COUNT(*) AS total_audio_files
FROM hymn_audio_files
WHERE is_active = true
UNION ALL
SELECT 
    'Audio Files with Plays',
    COUNT(DISTINCT audio_file_id)
FROM user_hymn_interactions
WHERE audio_file_id IS NOT NULL;

-- Show top played audio files
SELECT 
    audio_label,
    audio_type,
    total_plays,
    unique_listeners
FROM audio_file_analytics
WHERE total_plays > 0
ORDER BY total_plays DESC
LIMIT 10;


