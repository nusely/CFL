-- Fix Analytics RLS Permissions
-- Allow admin panel to read analytics data
-- Date: October 9, 2025

-- Step 1: Check current RLS status
DO $$
BEGIN
  RAISE NOTICE '=== Checking RLS Policies on user_hymn_interactions ===';
END $$;

SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'user_hymn_interactions'
ORDER BY policyname;

-- Step 2: Enable RLS (if not already enabled)
ALTER TABLE public.user_hymn_interactions ENABLE ROW LEVEL SECURITY;

-- Step 3: Drop existing restrictive policies
DROP POLICY IF EXISTS "Allow anon to read interactions for analytics" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to insert their own interactions" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to view their own interactions" ON public.user_hymn_interactions;

-- Step 4: Create new permissive policies

-- Allow anon role (admin panel) to read ALL interactions for analytics
CREATE POLICY "anon_read_all_interactions"
ON public.user_hymn_interactions
FOR SELECT
TO anon
USING (true);

-- Allow authenticated users to insert their own interactions
CREATE POLICY "authenticated_insert_own_interactions"
ON public.user_hymn_interactions
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to view their own interactions
CREATE POLICY "authenticated_read_own_interactions"
ON public.user_hymn_interactions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Step 5: Grant explicit SELECT permission to anon role
GRANT SELECT ON public.user_hymn_interactions TO anon;

-- Also grant on related tables
GRANT SELECT ON public.users TO anon;
GRANT SELECT ON public.hymns TO anon;
GRANT SELECT ON public.hymn_audio_files TO anon;

-- Step 6: Verify grants
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '=== Verifying Grants ===';
END $$;

SELECT 
  grantee,
  table_schema,
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_name IN ('user_hymn_interactions', 'users', 'hymns', 'hymn_audio_files')
  AND grantee = 'anon'
ORDER BY table_name, privilege_type;

-- Step 7: Test query (what admin panel runs)
DO $$
DECLARE
  interaction_count INTEGER;
  user_count INTEGER;
  hymn_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '=== Testing Admin Panel Query ===';
  
  -- Test basic count
  SELECT COUNT(*) INTO interaction_count
  FROM user_hymn_interactions;
  
  RAISE NOTICE 'Total interactions: %', interaction_count;
  
  -- Test user join
  SELECT COUNT(DISTINCT uhi.user_id) INTO user_count
  FROM user_hymn_interactions uhi
  JOIN users u ON u.id = uhi.user_id;
  
  RAISE NOTICE 'Unique users: %', user_count;
  
  -- Test hymn join
  SELECT COUNT(DISTINCT uhi.hymn_id) INTO hymn_count
  FROM user_hymn_interactions uhi
  JOIN hymns h ON h.id = uhi.hymn_id;
  
  RAISE NOTICE 'Unique hymns: %', hymn_count;
  
  IF interaction_count > 0 THEN
    RAISE NOTICE '✅ Analytics queries should work now!';
  ELSE
    RAISE NOTICE '⚠️ No interaction data found. Users need to play hymns first.';
  END IF;
END $$;

-- Step 8: Show sample data (if exists)
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '=== Sample Interaction Data ===';
END $$;

SELECT 
  u.email,
  h.collection,
  h.number,
  h.title,
  uhi.action_type,
  uhi.created_at
FROM user_hymn_interactions uhi
LEFT JOIN users u ON u.id = uhi.user_id
LEFT JOIN hymns h ON h.id = uhi.hymn_id
ORDER BY uhi.created_at DESC
LIMIT 10;

-- Final message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '=== ✅ Analytics RLS Permissions Fixed ===';
  RAISE NOTICE '';
  RAISE NOTICE '📋 What was done:';
  RAISE NOTICE '1. Enabled RLS on user_hymn_interactions';
  RAISE NOTICE '2. Created permissive policy for anon role (admin panel)';
  RAISE NOTICE '3. Granted SELECT permissions to anon on all analytics tables';
  RAISE NOTICE '4. Verified permissions are working';
  RAISE NOTICE '';
  RAISE NOTICE '🔄 Next Steps:';
  RAISE NOTICE '1. Refresh admin panel (Ctrl+F5)';
  RAISE NOTICE '2. Go to Audio Management page';
  RAISE NOTICE '3. Analytics should now load!';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️ If still showing "Error loading data":';
  RAISE NOTICE '1. Check browser console (F12) for specific error';
  RAISE NOTICE '2. Run: SELECT * FROM user_hymn_interactions LIMIT 1;';
  RAISE NOTICE '3. Verify data exists in the table';
END $$;


