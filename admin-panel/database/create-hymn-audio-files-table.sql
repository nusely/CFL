-- ============================================================
-- MULTI-AUDIO SUPPORT FOR HYMNS
-- ============================================================
-- This creates a new table to store multiple audio files per hymn
-- (Primary, Secondary 1, Secondary 2, etc.)
-- 
-- Date: October 9, 2025
-- ============================================================

-- Drop existing table if it exists
DROP TABLE IF EXISTS public.hymn_audio_files CASCADE;

-- Create hymn_audio_files table
CREATE TABLE public.hymn_audio_files (
    id SERIAL PRIMARY KEY,
    hymn_id INTEGER NOT NULL REFERENCES public.hymns(id) ON DELETE CASCADE,
    audio_type VARCHAR(20) NOT NULL DEFAULT 'primary', -- 'primary', 'secondary'
    audio_order INTEGER NOT NULL DEFAULT 1, -- 1 for primary, 2+ for secondary
    audio_file TEXT NOT NULL, -- Filename: LIS_037_Title.mp3 or LIS_037_Title_SEC1.mp3
    audio_url TEXT NOT NULL, -- Full R2 URL
    audio_label VARCHAR(100), -- Optional: "Original", "Choir Version", "Spanish", etc.
    duration INTEGER, -- Duration in seconds (optional)
    file_size BIGINT, -- File size in bytes (optional)
    uploaded_by UUID REFERENCES auth.users(id), -- Admin who uploaded
    is_active BOOLEAN DEFAULT true, -- Can be disabled without deletion
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT hymn_audio_files_type_check CHECK (audio_type IN ('primary', 'secondary')),
    CONSTRAINT hymn_audio_files_order_positive CHECK (audio_order > 0),
    CONSTRAINT hymn_audio_files_unique_order UNIQUE (hymn_id, audio_order)
);

-- Create indexes for faster queries
CREATE INDEX idx_hymn_audio_files_hymn_id ON public.hymn_audio_files(hymn_id);
CREATE INDEX idx_hymn_audio_files_type ON public.hymn_audio_files(audio_type);
CREATE INDEX idx_hymn_audio_files_active ON public.hymn_audio_files(is_active);
CREATE INDEX idx_hymn_audio_files_order ON public.hymn_audio_files(hymn_id, audio_order);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_hymn_audio_files_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER hymn_audio_files_updated_at
    BEFORE UPDATE ON public.hymn_audio_files
    FOR EACH ROW
    EXECUTE FUNCTION update_hymn_audio_files_updated_at();

-- ============================================================
-- MIGRATE EXISTING AUDIO DATA
-- ============================================================
-- Move existing audio from hymns table to hymn_audio_files table

DO $$
DECLARE
    migrated_count INTEGER := 0;
    hymn_record RECORD;
BEGIN
    RAISE NOTICE '🔄 Starting migration of existing audio data...';
    
    -- Insert existing audio as primary audio
    FOR hymn_record IN 
        SELECT id, audio_file, audio_url 
        FROM public.hymns 
        WHERE has_audio = true 
          AND audio_file IS NOT NULL 
          AND audio_url IS NOT NULL
    LOOP
        INSERT INTO public.hymn_audio_files (
            hymn_id,
            audio_type,
            audio_order,
            audio_file,
            audio_url,
            audio_label
        ) VALUES (
            hymn_record.id,
            'primary',
            1,
            hymn_record.audio_file,
            hymn_record.audio_url,
            'Original'
        )
        ON CONFLICT (hymn_id, audio_order) DO NOTHING;
        
        migrated_count := migrated_count + 1;
    END LOOP;
    
    RAISE NOTICE '✅ Migrated % existing audio files to hymn_audio_files table', migrated_count;
END $$;

-- ============================================================
-- CREATE VIEW FOR EASY QUERYING
-- ============================================================
-- This view makes it easy to get all audio for a hymn

CREATE OR REPLACE VIEW hymn_audio_summary AS
SELECT 
    h.id AS hymn_id,
    h.collection,
    h.number,
    h.title,
    COUNT(haf.id) AS total_audio_files,
    COUNT(CASE WHEN haf.audio_type = 'primary' THEN 1 END) AS primary_count,
    COUNT(CASE WHEN haf.audio_type = 'secondary' THEN 1 END) AS secondary_count,
    (
        SELECT audio_url 
        FROM hymn_audio_files 
        WHERE hymn_id = h.id 
          AND audio_type = 'primary' 
          AND is_active = true 
        ORDER BY audio_order 
        LIMIT 1
    ) AS primary_audio_url,
    (
        SELECT audio_file 
        FROM hymn_audio_files 
        WHERE hymn_id = h.id 
          AND audio_type = 'primary' 
          AND is_active = true 
        ORDER BY audio_order 
        LIMIT 1
    ) AS primary_audio_file,
    ARRAY_AGG(
        json_build_object(
            'id', haf.id,
            'audio_type', haf.audio_type,
            'audio_order', haf.audio_order,
            'audio_file', haf.audio_file,
            'audio_url', haf.audio_url,
            'audio_label', haf.audio_label,
            'duration', haf.duration,
            'file_size', haf.file_size,
            'is_active', haf.is_active
        ) ORDER BY haf.audio_order
    ) FILTER (WHERE haf.id IS NOT NULL) AS all_audio_files
FROM public.hymns h
LEFT JOIN public.hymn_audio_files haf ON h.id = haf.hymn_id AND haf.is_active = true
GROUP BY h.id, h.collection, h.number, h.title;

-- Grant permissions
GRANT SELECT ON hymn_audio_summary TO anon, authenticated;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Enable RLS
ALTER TABLE public.hymn_audio_files ENABLE ROW LEVEL SECURITY;

-- Allow public to read active audio files
CREATE POLICY "Allow public to read active audio files"
ON public.hymn_audio_files FOR SELECT
TO anon, authenticated
USING (is_active = true);

-- Allow authenticated users to insert (admins will use service role)
CREATE POLICY "Allow authenticated to insert audio files"
ON public.hymn_audio_files FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow authenticated users to update their own uploads
CREATE POLICY "Allow users to update their uploads"
ON public.hymn_audio_files FOR UPDATE
TO authenticated
USING (uploaded_by = auth.uid());

-- ============================================================
-- SAMPLE DATA (for testing)
-- ============================================================

DO $$
BEGIN
    -- Check if LIS #37 exists and add a secondary audio (demo)
    IF EXISTS (SELECT 1 FROM public.hymns WHERE collection = 'LIS' AND number = '37') THEN
        -- This is just a demo entry showing how secondary audio would look
        INSERT INTO public.hymn_audio_files (
            hymn_id,
            audio_type,
            audio_order,
            audio_file,
            audio_url,
            audio_label
        ) 
        SELECT 
            id,
            'secondary',
            2,
            'LIS_037_Master_The_Tempest_Is_Raging_SEC1.mp3',
            'https://example.com/LIS_037_Master_The_Tempest_Is_Raging_SEC1.mp3',
            'Choir Version'
        FROM public.hymns 
        WHERE collection = 'LIS' AND number = '37'
        ON CONFLICT (hymn_id, audio_order) DO NOTHING;
        
        RAISE NOTICE '📝 Added sample secondary audio for LIS #37 (for demo purposes)';
    END IF;
END $$;

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================

DO $$ 
BEGIN
    RAISE NOTICE '============================================================';
    RAISE NOTICE '✅ HYMN AUDIO FILES TABLE CREATED SUCCESSFULLY!';
    RAISE NOTICE '============================================================';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Table Structure:';
    RAISE NOTICE '   - id (SERIAL PRIMARY KEY)';
    RAISE NOTICE '   - hymn_id (INTEGER, references hymns)';
    RAISE NOTICE '   - audio_type (primary/secondary)';
    RAISE NOTICE '   - audio_order (1 for primary, 2+ for secondary)';
    RAISE NOTICE '   - audio_file (filename)';
    RAISE NOTICE '   - audio_url (R2 URL)';
    RAISE NOTICE '   - audio_label (optional label)';
    RAISE NOTICE '';
    RAISE NOTICE '🎵 Naming Convention:';
    RAISE NOTICE '   Primary:   LIS_037_Title.mp3';
    RAISE NOTICE '   Secondary: LIS_037_Title_SEC1.mp3';
    RAISE NOTICE '   Secondary: LIS_037_Title_SEC2.mp3';
    RAISE NOTICE '';
    RAISE NOTICE '📈 View Created: hymn_audio_summary';
    RAISE NOTICE '   Use this view to easily query hymns with their audio counts';
    RAISE NOTICE '';
    RAISE NOTICE '============================================================';
END $$;

-- Show summary
SELECT 
    'Total Audio Files' AS metric,
    COUNT(*) AS count
FROM public.hymn_audio_files
UNION ALL
SELECT 
    'Primary Audio Files',
    COUNT(*)
FROM public.hymn_audio_files
WHERE audio_type = 'primary'
UNION ALL
SELECT 
    'Secondary Audio Files',
    COUNT(*)
FROM public.hymn_audio_files
WHERE audio_type = 'secondary';

-- Show hymns with multiple audio files
SELECT 
    hymn_id,
    collection,
    number,
    title,
    total_audio_files,
    primary_count,
    secondary_count
FROM hymn_audio_summary
WHERE total_audio_files > 1
ORDER BY total_audio_files DESC;


