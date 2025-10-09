-- Check Analytics Data
-- Diagnose why analytics aren't showing in admin panel
-- Date: October 9, 2025

-- 1. Check if user_hymn_interactions table exists and has data
DO $$
BEGIN
  RAISE NOTICE '=== Checking user_hymn_interactions Table ===';
END $$;

SELECT 
  COUNT(*) as total_interactions,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT hymn_id) as unique_hymns,
  MIN(created_at) as earliest_interaction,
  MAX(created_at) as latest_interaction
FROM user_hymn_interactions;

-- 2. Check interactions by action type
SELECT 
  action_type,
  COUNT(*) as count,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT hymn_id) as unique_hymns
FROM user_hymn_interactions
GROUP BY action_type
ORDER BY count DESC;

-- 3. Check most played hymns
SELECT 
  h.collection,
  h.number,
  h.title,
  COUNT(*) as play_count
FROM user_hymn_interactions uhi
JOIN hymns h ON h.id = uhi.hymn_id
WHERE uhi.action_type = 'play'
GROUP BY h.id, h.collection, h.number, h.title
ORDER BY play_count DESC
LIMIT 10;

-- 4. Check most active users
SELECT 
  u.email,
  COUNT(*) as total_actions,
  SUM(CASE WHEN uhi.action_type = 'play' THEN 1 ELSE 0 END) as plays,
  SUM(CASE WHEN uhi.action_type = 'download' THEN 1 ELSE 0 END) as downloads,
  MAX(uhi.created_at) as last_active
FROM user_hymn_interactions uhi
JOIN users u ON u.id = uhi.user_id
GROUP BY u.id, u.email
ORDER BY total_actions DESC
LIMIT 10;

-- 5. Check RLS policies on user_hymn_interactions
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

-- 6. Check if anon role has access
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '=== Checking Permissions ===';
  RAISE NOTICE 'If analytics are still showing 0, check if:';
  RAISE NOTICE '1. Users have actually played hymns in the app';
  RAISE NOTICE '2. InteractionTrackingService is working in the mobile app';
  RAISE NOTICE '3. RLS policies allow ''anon'' role to read interactions';
END $$;

-- 7. Recent interactions (last 24 hours)
SELECT 
  COUNT(*) as interactions_last_24h,
  COUNT(DISTINCT user_id) as active_users_last_24h
FROM user_hymn_interactions
WHERE created_at >= NOW() - INTERVAL '24 hours';

-- 8. Daily activity (last 7 days)
SELECT 
  DATE(created_at) as date,
  COUNT(*) as total_interactions,
  COUNT(DISTINCT user_id) as unique_users,
  SUM(CASE WHEN action_type = 'play' THEN 1 ELSE 0 END) as plays,
  SUM(CASE WHEN action_type = 'download' THEN 1 ELSE 0 END) as downloads
FROM user_hymn_interactions
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;


