-- =====================================================
-- USER PROFILES AUTO-CREATION TRIGGER (SAFE VERSION)
-- =====================================================
-- Purpose: Automatically create user profiles when users sign up
-- This version works with EXISTING tables and doesn't require table ownership
-- =====================================================

-- Step 1: Create trigger function (optimized)
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER -- Run with elevated privileges to bypass RLS
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_first_name TEXT;
  v_last_name TEXT;
  v_subscription_status TEXT;
BEGIN
  -- Extract metadata from auth.users
  v_first_name := COALESCE(NEW.raw_user_meta_data->>'first_name', '');
  v_last_name := COALESCE(NEW.raw_user_meta_data->>'last_name', '');
  v_subscription_status := COALESCE(NEW.raw_user_meta_data->>'subscription_status', 'individual');
  
  -- Validate subscription status
  IF v_subscription_status NOT IN ('individual', 'premium', 'family', 'free') THEN
    v_subscription_status := 'individual';
  END IF;
  
  -- Insert user profile (ignore if already exists)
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
    NEW.id,
    NEW.email,
    v_first_name,
    v_last_name,
    v_subscription_status,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();
  
  -- Create default user settings (if user_settings table exists)
  BEGIN
    INSERT INTO public.user_settings (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION
    WHEN undefined_table THEN
      -- user_settings table doesn't exist, skip
      NULL;
    WHEN OTHERS THEN
      -- Log error but don't fail
      RAISE WARNING 'Failed to create user settings for %: %', NEW.id, SQLERRM;
  END;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Failed to create user profile for %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Add function comment
COMMENT ON FUNCTION public.handle_new_user() IS 'Automatically creates user profile when auth user is created';

-- =====================================================
-- Step 2: Create trigger (idempotent)
-- =====================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

COMMENT ON TRIGGER on_auth_user_created ON auth.users IS 'Triggers profile creation for new users';

-- =====================================================
-- Step 3: Grant permissions (safe - doesn't fail if already granted)
-- =====================================================
DO $$
BEGIN
  -- Grant execute on function
  GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated;
  RAISE NOTICE 'Granted permissions successfully';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Could not grant some permissions: %', SQLERRM;
END $$;

-- =====================================================
-- Step 4: Backfill existing auth users (optional)
-- =====================================================
DO $$
DECLARE
  auth_user RECORD;
  v_count INTEGER := 0;
  v_errors INTEGER := 0;
BEGIN
  FOR auth_user IN 
    SELECT au.id, au.email, au.raw_user_meta_data
    FROM auth.users au
    LEFT JOIN public.users pu ON au.id = pu.id
    WHERE pu.id IS NULL
    LIMIT 100 -- Safety limit
  LOOP
    BEGIN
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
        auth_user.id,
        auth_user.email,
        COALESCE(auth_user.raw_user_meta_data->>'first_name', ''),
        COALESCE(auth_user.raw_user_meta_data->>'last_name', ''),
        COALESCE(auth_user.raw_user_meta_data->>'subscription_status', 'individual'),
        NOW(),
        NOW()
      )
      ON CONFLICT (id) DO NOTHING;
      
      v_count := v_count + 1;
    EXCEPTION
      WHEN OTHERS THEN
        v_errors := v_errors + 1;
        RAISE WARNING 'Failed to backfill user %: %', auth_user.id, SQLERRM;
    END;
  END LOOP;
  
  IF v_count > 0 THEN
    RAISE NOTICE 'Backfilled % user profiles (% errors)', v_count, v_errors;
  ELSE
    RAISE NOTICE 'No users needed backfilling';
  END IF;
END $$;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
-- Uncomment these to verify the setup:

-- Check if trigger exists:
-- SELECT trigger_name, event_manipulation, event_object_table 
-- FROM information_schema.triggers 
-- WHERE trigger_name = 'on_auth_user_created';

-- Check if function exists:
-- SELECT proname, prosrc 
-- FROM pg_proc 
-- WHERE proname = 'handle_new_user';

-- Check for orphaned auth users (no profile):
-- SELECT COUNT(*) as orphaned_users
-- FROM auth.users au
-- LEFT JOIN public.users pu ON au.id = pu.id
-- WHERE pu.id IS NULL;

-- =====================================================
-- NOTES
-- =====================================================
-- 1. This script is SAFE to run multiple times
-- 2. Works with EXISTING tables (doesn't recreate them)
-- 3. Doesn't require table ownership
-- 4. Includes error handling to prevent auth failures
-- 5. Backfills up to 100 existing users (for safety)
-- 6. If you have more than 100 orphaned users, run the backfill again

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '✅ User profiles trigger setup completed successfully!';
  RAISE NOTICE 'ℹ️  New users will automatically get profiles';
  RAISE NOTICE 'ℹ️  Run verification queries above to confirm';
END $$;



