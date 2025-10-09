-- ================================================
-- DEBUG ANALYTICS QUERIES
-- ================================================
-- Let's test each query that the analytics service uses

-- Test 1: Check users count
SELECT 
  'Users Count' as test,
  COUNT(*) as count
FROM users;

-- Test 2: Check hymns count
SELECT 
  'Hymns Count' as test,
  COUNT(*) as count
FROM hymns;

-- Test 3: Check hymns with audio
SELECT 
  'Hymns with Audio' as test,
  COUNT(*) as count
FROM hymns 
WHERE has_audio = true;

-- Test 4: Check user interactions (last 24 hours)
SELECT 
  'Recent Interactions' as test,
  COUNT(*) as count,
  MIN(created_at) as earliest,
  MAX(created_at) as latest
FROM user_hymn_interactions 
WHERE created_at >= NOW() - INTERVAL '24 hours';

-- Test 5: Check all interactions
SELECT 
  'All Interactions' as test,
  COUNT(*) as total_count,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT hymn_id) as unique_hymns
FROM user_hymn_interactions;

-- Test 6: Check interactions by type
SELECT 
  'Interactions by Type' as test,
  action_type,
  COUNT(*) as count
FROM user_hymn_interactions
GROUP BY action_type
ORDER BY count DESC;

-- Test 7: Check active users (users with interactions in last 24h)
SELECT 
  'Active Users (24h)' as test,
  COUNT(DISTINCT user_id) as count
FROM user_hymn_interactions 
WHERE created_at >= NOW() - INTERVAL '24 hours';

-- Test 8: Check most played hymns
SELECT 
  'Most Played Hymns' as test,
  h.title,
  h.number,
  h.collection,
  COUNT(*) as play_count
FROM user_hymn_interactions i
JOIN hymns h ON i.hymn_id = h.id
WHERE i.action_type = 'play'
GROUP BY h.id, h.title, h.number, h.collection
ORDER BY play_count DESC
LIMIT 5;

-- Test 9: Check daily activity (last 7 days)
SELECT 
  'Daily Activity (7 days)' as test,
  DATE(created_at) as date,
  COUNT(*) as total_actions,
  SUM(CASE WHEN action_type = 'play' THEN 1 ELSE 0 END) as plays,
  COUNT(DISTINCT user_id) as unique_users
FROM user_hymn_interactions 
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- Test 10: Check if there are any issues with the queries
SELECT 
  'Query Issues Check' as test,
  CASE 
    WHEN (SELECT COUNT(*) FROM users) = 0 THEN 'No users found'
    WHEN (SELECT COUNT(*) FROM hymns) = 0 THEN 'No hymns found'
    WHEN (SELECT COUNT(*) FROM user_hymn_interactions) = 0 THEN 'No interactions found'
    ELSE 'Data exists - issue might be in analytics service'
  END as issue;

