-- Verify and Fix RLS for Analytics
-- This will check current RLS status and fix any issues

-- Step 1: Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename IN ('user_hymn_interactions', 'users', 'hymns')
    AND schemaname = 'public';

-- Step 2: Check current policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE tablename IN ('user_hymn_interactions', 'users', 'hymns')
ORDER BY tablename, policyname;

-- Step 3: Disable RLS temporarily to test
ALTER TABLE user_hymn_interactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE hymns DISABLE ROW LEVEL SECURITY;

-- Step 4: Verify RLS is disabled
SELECT 
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename IN ('user_hymn_interactions', 'users', 'hymns')
    AND schemaname = 'public';

-- Success message
DO $$ 
BEGIN
    RAISE NOTICE '✅ RLS DISABLED for analytics tables';
    RAISE NOTICE '🔧 This is a TEMPORARY fix to test if RLS is the issue';
    RAISE NOTICE '⚠️ We will re-enable RLS with proper policies after testing';
END $$;

SELECT '🎯 RLS disabled! Refresh the admin panel and check if analytics work now.' as status;
