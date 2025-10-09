-- ================================================
-- DIAGNOSTIC: Check Table Types and Identify Mismatch
-- ================================================

-- Check hymns table structure
SELECT 
  'hymns table' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'hymns' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check users table structure  
SELECT 
  'users table' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'users' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if user_hymn_interactions table exists and its structure
SELECT 
  'user_hymn_interactions table' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'user_hymn_interactions' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check foreign key constraints
SELECT 
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  ccu.data_type AS foreign_data_type
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'user_hymn_interactions'
  AND tc.table_schema = 'public';

-- Sample some actual data to see the types
SELECT 
  'Sample hymns data' as info,
  id,
  title,
  number,
  collection,
  pg_typeof(id) as id_type
FROM hymns 
LIMIT 5;

-- Sample users data
SELECT 
  'Sample users data' as info,
  id,
  email,
  pg_typeof(id) as id_type
FROM users 
LIMIT 3;

-- Check if there are any existing interactions
SELECT 
  'Existing interactions' as info,
  COUNT(*) as count
FROM user_hymn_interactions;

-- If interactions exist, show sample
SELECT 
  'Sample interactions' as info,
  user_id,
  hymn_id,
  action_type,
  pg_typeof(user_id) as user_id_type,
  pg_typeof(hymn_id) as hymn_id_type,
  created_at
FROM user_hymn_interactions 
LIMIT 5;

