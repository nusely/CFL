-- ================================================
-- Fix Admin Analytics Access - RLS Policies
-- ================================================
-- The admin panel can't see interaction data due to RLS policies
-- This script fixes the permissions

-- Check current RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'user_hymn_interactions';

-- Drop existing policies and recreate with better permissions
DROP POLICY IF EXISTS "Users can insert their own interactions" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Users can view their own interactions" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Admins can view all interactions" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Service role can do anything" ON public.user_hymn_interactions;

-- Create new policies that work better with admin panel
CREATE POLICY "Allow authenticated users to insert their own interactions"
  ON public.user_hymn_interactions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to view their own interactions"
  ON public.user_hymn_interactions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow service role (used by admin panel) to do everything
CREATE POLICY "Allow service role full access"
  ON public.user_hymn_interactions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Allow authenticated users to read all interactions (for admin panel)
CREATE POLICY "Allow authenticated users to read all interactions"
  ON public.user_hymn_interactions
  FOR SELECT
  TO authenticated
  USING (true);

-- Test if we can now see the data
SELECT 
  'RLS Test' as test,
  COUNT(*) as total_interactions,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT hymn_id) as unique_hymns
FROM user_hymn_interactions;

-- Show sample data
SELECT 
  u.email,
  h.title,
  h.number,
  i.action_type,
  i.created_at
FROM user_hymn_interactions i
JOIN users u ON i.user_id = u.id
JOIN hymns h ON i.hymn_id = h.id
ORDER BY i.created_at DESC
LIMIT 10;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ RLS policies updated! Admin panel should now be able to see interaction data.';
END $$;
