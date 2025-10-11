-- =====================================================
-- DISABLE TRIGGER - LET APP HANDLE PROFILE CREATION
-- =====================================================
-- The trigger is causing permission issues
-- The app already has code to create profiles manually
-- This is a working solution until we can fix the permissions
-- =====================================================

-- Drop the trigger (but keep the function in case we want to re-enable later)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Verify it's gone
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.triggers 
      WHERE trigger_name = 'on_auth_user_created'
    ) 
    THEN '❌ Trigger still exists'
    ELSE '✅ Trigger successfully disabled'
  END as status;

-- Show current orphaned users (these will be created by the app on next login)
SELECT 
  COUNT(*) as users_without_profiles,
  'These will be created when users sign in' as note
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL;

-- =====================================================
-- IMPORTANT NOTES:
-- =====================================================
-- 1. The app will now create profiles manually during signup
-- 2. This is actually more reliable given the permission issues
-- 3. The app code already has this fallback logic
-- 4. You can test signup now - it should work!
-- =====================================================

SELECT '📱 Now test signup in your app - it should work!' as next_step;



