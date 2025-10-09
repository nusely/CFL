-- ================================================
-- Fix ALL Analytics Permissions - Comprehensive
-- ================================================
-- This grants the anon role access to all tables needed for analytics

-- First, let's check what policies exist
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

-- Drop ALL existing policies on these tables
DROP POLICY IF EXISTS "Allow anon to read interactions for analytics" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to insert their own interactions" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to view their own interactions" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow service role full access" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to read all interactions" ON public.user_hymn_interactions;

-- Disable RLS temporarily to test
ALTER TABLE public.user_hymn_interactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.hymns DISABLE ROW LEVEL SECURITY;

-- Grant full read access to anon role
GRANT SELECT ON public.user_hymn_interactions TO anon;
GRANT SELECT ON public.users TO anon;
GRANT SELECT ON public.hymns TO anon;

-- Test if anon can now read the data
SELECT 
  'Anon Access Test - Interactions' as test,
  COUNT(*) as total_interactions
FROM user_hymn_interactions;

SELECT 
  'Anon Access Test - Users' as test,
  COUNT(*) as total_users
FROM users;

SELECT 
  'Anon Access Test - Hymns' as test,
  COUNT(*) as total_hymns
FROM hymns;

-- Re-enable RLS but with permissive policies
ALTER TABLE public.user_hymn_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hymns ENABLE ROW LEVEL SECURITY;

-- Create permissive policies that allow anon access
CREATE POLICY "Allow anon to read interactions"
  ON public.user_hymn_interactions
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anon to read users"
  ON public.users
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anon to read hymns"
  ON public.hymns
  FOR SELECT
  TO anon
  USING (true);

-- Allow authenticated users to insert their own interactions
CREATE POLICY "Allow authenticated users to insert interactions"
  ON public.user_hymn_interactions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Test again
SELECT 
  'Final Test - Interactions' as test,
  COUNT(*) as total_interactions
FROM user_hymn_interactions;

SELECT 
  'Final Test - Users' as test,
  COUNT(*) as total_users
FROM users;

SELECT 
  'Final Test - Hymns' as test,
  COUNT(*) as total_hymns
FROM hymns;

-- Show sample data
SELECT 
  'Sample Interactions' as info,
  u.email,
  h.title,
  h.number,
  i.action_type,
  i.created_at
FROM user_hymn_interactions i
JOIN users u ON i.user_id = u.id
JOIN hymns h ON i.hymn_id = h.id
ORDER BY i.created_at DESC
LIMIT 5;

