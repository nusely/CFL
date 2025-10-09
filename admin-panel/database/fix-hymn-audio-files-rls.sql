-- ============================================================
-- FIX RLS POLICIES FOR HYMN AUDIO FILES
-- ============================================================
-- Ensures admin panel (using anon key) can manage audio files
-- Date: October 9, 2025
-- ============================================================

DO $$ 
BEGIN
    RAISE NOTICE '🔧 Fixing RLS policies for hymn_audio_files...';
    
    -- Drop existing policies
    DROP POLICY IF EXISTS "Allow public to read active audio files" ON public.hymn_audio_files;
    DROP POLICY IF EXISTS "Allow authenticated to insert audio files" ON public.hymn_audio_files;
    DROP POLICY IF EXISTS "Allow users to update their uploads" ON public.hymn_audio_files;
    
    RAISE NOTICE '✅ Dropped old policies';
END $$;

-- ============================================================
-- CREATE NEW POLICIES
-- ============================================================

-- 1. Allow EVERYONE (anon + authenticated) to read active audio files
CREATE POLICY "Allow everyone to read active audio files"
ON public.hymn_audio_files FOR SELECT
TO anon, authenticated
USING (is_active = true);

-- 2. Allow anon (admin panel) to INSERT audio files
CREATE POLICY "Allow anon to insert audio files"
ON public.hymn_audio_files FOR INSERT
TO anon
WITH CHECK (true);

-- 3. Allow authenticated users to INSERT audio files
CREATE POLICY "Allow authenticated to insert audio files"
ON public.hymn_audio_files FOR INSERT
TO authenticated
WITH CHECK (true);

-- 4. Allow anon (admin panel) to UPDATE audio files
CREATE POLICY "Allow anon to update audio files"
ON public.hymn_audio_files FOR UPDATE
TO anon
USING (true);

-- 5. Allow authenticated users to UPDATE their own uploads
CREATE POLICY "Allow authenticated to update their uploads"
ON public.hymn_audio_files FOR UPDATE
TO authenticated
USING (uploaded_by = auth.uid());

-- 6. Allow anon (admin panel) to DELETE audio files
CREATE POLICY "Allow anon to delete audio files"
ON public.hymn_audio_files FOR DELETE
TO anon
USING (true);

-- 7. Allow authenticated users to DELETE their own uploads
CREATE POLICY "Allow authenticated to delete their uploads"
ON public.hymn_audio_files FOR DELETE
TO authenticated
USING (uploaded_by = auth.uid());

-- ============================================================
-- GRANT TABLE PERMISSIONS
-- ============================================================

-- Grant all permissions to anon and authenticated
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hymn_audio_files TO anon, authenticated;

-- Grant sequence permissions (for serial ID)
GRANT USAGE, SELECT ON SEQUENCE hymn_audio_files_id_seq TO anon, authenticated;

-- ============================================================
-- VERIFICATION
-- ============================================================

DO $$ 
BEGIN
    RAISE NOTICE '============================================================';
    RAISE NOTICE '✅ RLS POLICIES FIXED FOR HYMN_AUDIO_FILES!';
    RAISE NOTICE '============================================================';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Policies Created:';
    RAISE NOTICE '   1. Allow everyone to read active audio files';
    RAISE NOTICE '   2. Allow anon to insert audio files';
    RAISE NOTICE '   3. Allow authenticated to insert audio files';
    RAISE NOTICE '   4. Allow anon to update audio files';
    RAISE NOTICE '   5. Allow authenticated to update their uploads';
    RAISE NOTICE '   6. Allow anon to delete audio files';
    RAISE NOTICE '   7. Allow authenticated to delete their uploads';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Admin panel can now manage audio files!';
    RAISE NOTICE '✅ Mobile app can read active audio files!';
    RAISE NOTICE '';
    RAISE NOTICE '============================================================';
END $$;

-- Show current policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies
WHERE tablename = 'hymn_audio_files'
ORDER BY policyname;


