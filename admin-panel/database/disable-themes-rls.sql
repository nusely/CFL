-- Disable Row Level Security on themes table
-- This allows the admin panel to read themes without authentication issues

ALTER TABLE themes DISABLE ROW LEVEL SECURITY;

-- Also disable RLS on collections table
ALTER TABLE collections DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT 
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('themes', 'collections');

-- Test query
SELECT COUNT(*) as theme_count FROM themes;
SELECT COUNT(*) as collection_count FROM collections;



