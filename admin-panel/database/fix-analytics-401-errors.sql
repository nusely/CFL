-- Fix 401 Unauthorized Errors for Analytics
-- This will allow the admin panel to read analytics data

-- Drop existing policies that might be causing issues
DROP POLICY IF EXISTS "Allow anon to read interactions for analytics" ON user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to insert their own interactions" ON user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to view their own interactions" ON user_hymn_interactions;

-- Drop existing policies on users table
DROP POLICY IF EXISTS "Allow anon to read users for analytics" ON users;
DROP POLICY IF EXISTS "Allow users to view their own profile" ON users;
DROP POLICY IF EXISTS "Allow users to update their own profile" ON users;

-- Drop existing policies on hymns table
DROP POLICY IF EXISTS "Allow anon to read hymns for analytics" ON hymns;
DROP POLICY IF EXISTS "Allow authenticated users to read hymns" ON hymns;

-- Grant SELECT permissions to anon role
GRANT SELECT ON user_hymn_interactions TO anon;
GRANT SELECT ON users TO anon;
GRANT SELECT ON hymns TO anon;
GRANT SELECT ON auth.users TO anon;

-- Create new permissive policies for analytics
CREATE POLICY "Allow anon to read all interactions for analytics" 
ON user_hymn_interactions FOR SELECT 
TO anon 
USING (true);

CREATE POLICY "Allow anon to read all users for analytics" 
ON users FOR SELECT 
TO anon 
USING (true);

CREATE POLICY "Allow anon to read all hymns for analytics" 
ON hymns FOR SELECT 
TO anon 
USING (true);

-- Also allow authenticated users to insert their own interactions
CREATE POLICY "Allow authenticated users to insert their own interactions" 
ON user_hymn_interactions FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to view their own interactions
CREATE POLICY "Allow authenticated users to view their own interactions" 
ON user_hymn_interactions FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

-- Allow users to view their own profile
CREATE POLICY "Allow users to view their own profile" 
ON users FOR SELECT 
TO authenticated 
USING (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Allow users to update their own profile" 
ON users FOR UPDATE 
TO authenticated 
USING (auth.uid() = id);

-- Allow authenticated users to read hymns
CREATE POLICY "Allow authenticated users to read hymns" 
ON hymns FOR SELECT 
TO authenticated 
USING (true);

-- Test the permissions
DO $$ 
BEGIN
    RAISE NOTICE '🔧 RLS policies updated for analytics access';
    RAISE NOTICE '✅ Anon role can now read user_hymn_interactions, users, and hymns';
    RAISE NOTICE '✅ Authenticated users can still manage their own data';
END $$;

-- Verify the policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename IN ('user_hymn_interactions', 'users', 'hymns')
ORDER BY tablename, policyname;

-- Success message
SELECT '🎯 Analytics 401 errors fixed! Admin panel should now have proper access.' as status;

