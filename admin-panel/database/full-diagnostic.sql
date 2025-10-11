-- =====================================================
-- FULL DIAGNOSTIC - FIND THE ACTUAL PROBLEM
-- =====================================================

-- 1. Check table structure
SELECT 
  '=== TABLE STRUCTURE ===' as section,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'users'
ORDER BY ordinal_position;

-- 2. Check RLS status
SELECT 
  '=== RLS STATUS ===' as section,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'users';

-- 3. Check permissions for authenticated role
SELECT 
  '=== PERMISSIONS ===' as section,
  'authenticated can SELECT' as check_type,
  has_table_privilege('authenticated', 'public.users', 'SELECT') as granted
UNION ALL
SELECT 
  '=== PERMISSIONS ===' as section,
  'authenticated can INSERT' as check_type,
  has_table_privilege('authenticated', 'public.users', 'INSERT') as granted;

-- 4. Check if trigger still exists
SELECT 
  '=== TRIGGER STATUS ===' as section,
  COUNT(*) as trigger_count
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- 5. Try to manually insert a test row (this will show the exact error)
DO $$
DECLARE
  test_id UUID := gen_random_uuid();
BEGIN
  RAISE NOTICE '=== TESTING INSERT ===';
  RAISE NOTICE 'Attempting to insert test user...';
  
  INSERT INTO public.users (
    id,
    email,
    first_name,
    last_name,
    subscription_status,
    created_at,
    updated_at
  )
  VALUES (
    test_id,
    'test@example.com',
    'Test',
    'User',
    'individual',
    NOW(),
    NOW()
  );
  
  RAISE NOTICE '✅ INSERT successful!';
  
  -- Clean up
  DELETE FROM public.users WHERE id = test_id;
  RAISE NOTICE '✅ Test cleaned up';
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '❌ INSERT FAILED with error:';
    RAISE NOTICE 'Error code: %', SQLSTATE;
    RAISE NOTICE 'Error message: %', SQLERRM;
END $$;

-- 6. Show table owner
SELECT 
  '=== TABLE OWNER ===' as section,
  tableowner
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'users';



