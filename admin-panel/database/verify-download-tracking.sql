-- ================================================
-- Verify Download Tracking Setup
-- ================================================
-- Run this in Supabase SQL Editor to check if download tracking is working

-- 1. Check if user_hymn_interactions table exists
SELECT 
  'Table exists: user_hymn_interactions' as check_name,
  COUNT(*) as table_count
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name = 'user_hymn_interactions';

-- 2. Check table structure
SELECT 
  'Table columns' as check_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'user_hymn_interactions'
ORDER BY ordinal_position;

-- 3. Check RLS policies
SELECT 
  'RLS Policies' as check_name,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'user_hymn_interactions';

-- 4. Count total interactions by type
SELECT 
  'Total interactions by type' as check_name,
  action_type,
  COUNT(*) as count,
  MIN(created_at) as first_interaction,
  MAX(created_at) as latest_interaction
FROM public.user_hymn_interactions
GROUP BY action_type
ORDER BY count DESC;

-- 5. Check if downloads exist
SELECT 
  'Download interactions' as check_name,
  COUNT(*) as total_downloads,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT hymn_id) as unique_hymns
FROM public.user_hymn_interactions
WHERE action_type = 'download';

-- 6. Show recent download interactions
SELECT 
  'Recent downloads (last 10)' as check_name,
  id,
  user_id,
  hymn_id,
  action_type,
  created_at,
  metadata
FROM public.user_hymn_interactions
WHERE action_type = 'download'
ORDER BY created_at DESC
LIMIT 10;

-- 7. Check user permissions
SELECT 
  'User permissions' as check_name,
  grantee,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
AND table_name = 'user_hymn_interactions'
AND grantee IN ('authenticated', 'service_role', 'anon');

-- 8. Test insert (will fail if RLS blocks it)
-- Uncomment to test (replace UUIDs with real values)
/*
INSERT INTO public.user_hymn_interactions (
  user_id,
  hymn_id,
  action_type,
  created_at
) VALUES (
  auth.uid(),  -- Current user
  1,           -- Test hymn ID
  'download',
  NOW()
);
*/

-- 9. Check for errors in recent interactions
SELECT 
  'All interactions (last 20)' as check_name,
  id,
  user_id,
  hymn_id,
  action_type,
  created_at
FROM public.user_hymn_interactions
ORDER BY created_at DESC
LIMIT 20;

-- 10. Summary
DO $$
DECLARE
  download_count INTEGER;
  play_count INTEGER;
  favorite_count INTEGER;
  total_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO download_count FROM public.user_hymn_interactions WHERE action_type = 'download';
  SELECT COUNT(*) INTO play_count FROM public.user_hymn_interactions WHERE action_type = 'play';
  SELECT COUNT(*) INTO favorite_count FROM public.user_hymn_interactions WHERE action_type = 'favorite';
  SELECT COUNT(*) INTO total_count FROM public.user_hymn_interactions;
  
  RAISE NOTICE '================================================';
  RAISE NOTICE 'DOWNLOAD TRACKING SUMMARY';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Total Interactions: %', total_count;
  RAISE NOTICE 'Total Downloads: %', download_count;
  RAISE NOTICE 'Total Plays: %', play_count;
  RAISE NOTICE 'Total Favorites: %', favorite_count;
  RAISE NOTICE '================================================';
  
  IF download_count = 0 THEN
    RAISE WARNING '⚠️  NO DOWNLOADS FOUND! Possible issues:';
    RAISE WARNING '   1. Users are not authenticated when downloading';
    RAISE WARNING '   2. Mobile app tracking code not being called';
    RAISE WARNING '   3. RLS policies blocking inserts';
    RAISE WARNING '   4. Network/connection issues';
  ELSE
    RAISE NOTICE '✅ Download tracking is working! Found % downloads', download_count;
  END IF;
END $$;

