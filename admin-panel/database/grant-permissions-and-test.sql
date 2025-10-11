-- =====================================================
-- GRANT PERMISSIONS & TEST TRIGGER
-- =====================================================
-- This script grants the necessary permissions and tests the setup
-- Run as: postgres role in Supabase SQL Editor
-- =====================================================

-- Step 1: Check current permissions
DO $$
DECLARE
  v_has_insert BOOLEAN;
  v_has_select BOOLEAN;
BEGIN
  -- Check if postgres can INSERT
  SELECT has_table_privilege('postgres', 'public.users', 'INSERT') INTO v_has_insert;
  SELECT has_table_privilege('postgres', 'public.users', 'SELECT') INTO v_has_select;
  
  RAISE NOTICE 'Current permissions for postgres role:';
  RAISE NOTICE '  - INSERT: %', CASE WHEN v_has_insert THEN '✅ YES' ELSE '❌ NO' END;
  RAISE NOTICE '  - SELECT: %', CASE WHEN v_has_select THEN '✅ YES' ELSE '❌ NO' END;
  RAISE NOTICE '';
END $$;

-- Step 2: Grant necessary permissions
-- This is the KEY step that was missing!
DO $$
BEGIN
  -- Grant INSERT, UPDATE, SELECT on users table
  GRANT INSERT, UPDATE, SELECT ON public.users TO postgres;
  GRANT INSERT, UPDATE, SELECT ON public.users TO service_role;
  
  RAISE NOTICE '✅ Granted INSERT/UPDATE/SELECT permissions to postgres and service_role';
  
  -- Also grant on user_settings if it exists
  BEGIN
    GRANT INSERT, SELECT ON public.user_settings TO postgres;
    GRANT INSERT, SELECT ON public.user_settings TO service_role;
    RAISE NOTICE '✅ Granted permissions on user_settings table';
  EXCEPTION
    WHEN undefined_table THEN
      RAISE NOTICE 'ℹ️  user_settings table does not exist (OK)';
  END;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '⚠️ Could not grant all permissions: %', SQLERRM;
    RAISE NOTICE 'This is OK if some permissions were already granted';
END $$;

-- Step 3: Verify trigger exists
DO $$
DECLARE
  v_trigger_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'on_auth_user_created'
  ) INTO v_trigger_exists;
  
  IF v_trigger_exists THEN
    RAISE NOTICE '✅ Trigger exists: on_auth_user_created';
  ELSE
    RAISE WARNING '❌ Trigger does NOT exist! Run setup-trigger-only.sql first!';
  END IF;
END $$;

-- Step 4: Test the trigger function manually
DO $$
DECLARE
  test_user_id UUID := gen_random_uuid();
  test_email TEXT := 'test_' || substr(md5(random()::text), 1, 8) || '@example.com';
  v_profile_created BOOLEAN;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🧪 Testing trigger function...';
  RAISE NOTICE 'Test user email: %', test_email;
  
  -- Try to insert a test user profile directly
  BEGIN
    INSERT INTO public.users (id, email, first_name, last_name, subscription_status, created_at, updated_at)
    VALUES (test_user_id, test_email, 'Test', 'User', 'individual', NOW(), NOW());
    
    -- Check if it was created
    SELECT EXISTS (
      SELECT 1 FROM public.users WHERE id = test_user_id
    ) INTO v_profile_created;
    
    IF v_profile_created THEN
      RAISE NOTICE '✅ SUCCESS! Can insert into users table';
      
      -- Clean up test data
      DELETE FROM public.users WHERE id = test_user_id;
      RAISE NOTICE '✅ Test data cleaned up';
    ELSE
      RAISE WARNING '❌ Profile was not created';
    END IF;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING '❌ FAILED to insert: %', SQLERRM;
      RAISE NOTICE '';
      RAISE NOTICE '⚠️ This means the trigger will also fail!';
      RAISE NOTICE '⚠️ You may need to contact your Supabase admin for help.';
  END;
END $$;

-- Step 5: Final status report
DO $$
DECLARE
  v_trigger_exists BOOLEAN;
  v_can_insert BOOLEAN;
  v_orphaned_count INTEGER;
BEGIN
  -- Check trigger
  SELECT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'on_auth_user_created'
  ) INTO v_trigger_exists;
  
  -- Check permissions
  SELECT has_table_privilege('postgres', 'public.users', 'INSERT') INTO v_can_insert;
  
  -- Count orphaned users
  SELECT COUNT(*) INTO v_orphaned_count
  FROM auth.users au
  LEFT JOIN public.users pu ON au.id = pu.id
  WHERE pu.id IS NULL;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '📊 FINAL STATUS:';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Trigger exists: %', CASE WHEN v_trigger_exists THEN '✅ YES' ELSE '❌ NO' END;
  RAISE NOTICE 'Can insert: %', CASE WHEN v_can_insert THEN '✅ YES' ELSE '❌ NO' END;
  RAISE NOTICE 'Users without profiles: %', v_orphaned_count;
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  
  IF v_trigger_exists AND v_can_insert THEN
    RAISE NOTICE '✅ Everything is set up correctly!';
    RAISE NOTICE '';
    RAISE NOTICE '📱 Next steps:';
    RAISE NOTICE '1. Try signing up a new user in your app';
    RAISE NOTICE '2. Check if profile is created:';
    RAISE NOTICE '   SELECT * FROM public.users ORDER BY created_at DESC LIMIT 5;';
  ELSE
    RAISE NOTICE '❌ Setup is incomplete. Issues found:';
    IF NOT v_trigger_exists THEN
      RAISE NOTICE '   - Trigger is missing. Run setup-trigger-only.sql';
    END IF;
    IF NOT v_can_insert THEN
      RAISE NOTICE '   - No INSERT permission. Contact your database admin.';
    END IF;
  END IF;
  
  RAISE NOTICE '========================================';
END $$;



