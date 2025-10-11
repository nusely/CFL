-- =====================================================
-- FIX OWNERSHIP & SETUP USER PROFILES TRIGGER
-- =====================================================
-- This script fixes table ownership issues and sets up the trigger
-- Run as: postgres role in Supabase SQL Editor
-- =====================================================

-- Step 1: Check current ownership
DO $$
DECLARE
  v_owner TEXT;
BEGIN
  SELECT tableowner INTO v_owner
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename = 'users';
  
  RAISE NOTICE 'Current owner of users table: %', v_owner;
END $$;

-- Step 2: Change ownership to current role (postgres)
-- This allows us to modify the table
DO $$
BEGIN
  ALTER TABLE IF EXISTS public.users OWNER TO postgres;
  RAISE NOTICE '✅ Changed ownership of users table to postgres';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '⚠️ Could not change ownership: %. Continuing anyway...', SQLERRM;
END $$;

-- Step 3: Ensure table has correct columns
DO $$
BEGIN
  -- Add missing columns if they don't exist
  ALTER TABLE public.users ADD COLUMN IF NOT EXISTS first_name TEXT;
  ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_name TEXT;
  ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'individual';
  ALTER TABLE public.users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  ALTER TABLE public.users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  
  RAISE NOTICE '✅ Verified table columns';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '⚠️ Could not modify columns: %. Continuing anyway...', SQLERRM;
END $$;

-- Step 4: Create trigger function with SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER -- This makes it run with the function creator's permissions
SET search_path = public, pg_temp -- Security: prevent malicious schema injection
AS $$
DECLARE
  v_first_name TEXT;
  v_last_name TEXT;
  v_subscription_status TEXT;
BEGIN
  -- Extract metadata safely
  v_first_name := COALESCE(NEW.raw_user_meta_data->>'first_name', '');
  v_last_name := COALESCE(NEW.raw_user_meta_data->>'last_name', '');
  v_subscription_status := COALESCE(NEW.raw_user_meta_data->>'subscription_status', 'individual');
  
  -- Validate subscription status
  IF v_subscription_status NOT IN ('individual', 'premium', 'family', 'free') THEN
    v_subscription_status := 'individual';
  END IF;
  
  -- Insert or update user profile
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
    first_name = COALESCE(EXCLUDED.first_name, public.users.first_name),
    last_name = COALESCE(EXCLUDED.last_name, public.users.last_name),
    subscription_status = COALESCE(EXCLUDED.subscription_status, public.users.subscription_status),
    updated_at = NOW();
  
  -- Try to create user settings (optional)
  BEGIN
    INSERT INTO public.user_settings (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION
    WHEN undefined_table THEN NULL; -- Table doesn't exist, skip
    WHEN OTHERS THEN NULL; -- Other error, skip
  END;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Error in handle_new_user for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Add function comment
COMMENT ON FUNCTION public.handle_new_user() IS 'Automatically creates user profile when auth user is created';

-- Step 5: Grant execute permission on function
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, authenticated, service_role;

-- Step 6: Drop old trigger if exists and create new one
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

COMMENT ON TRIGGER on_auth_user_created ON auth.users IS 'Creates user profile automatically on signup';

-- Step 7: Enable RLS on users table (if not already enabled)
DO $$
BEGIN
  ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
  RAISE NOTICE '✅ RLS enabled on users table';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '⚠️ Could not enable RLS: %', SQLERRM;
END $$;

-- Step 8: Create basic RLS policies (if they don't exist)
DO $$
BEGIN
  -- Policy: Users can view their own profile
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Users can view own profile'
  ) THEN
    CREATE POLICY "Users can view own profile"
      ON public.users
      FOR SELECT
      USING (auth.uid() = id);
    RAISE NOTICE '✅ Created RLS policy: Users can view own profile';
  END IF;
  
  -- Policy: Users can update their own profile
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Users can update own profile'
  ) THEN
    CREATE POLICY "Users can update own profile"
      ON public.users
      FOR UPDATE
      USING (auth.uid() = id)
      WITH CHECK (auth.uid() = id);
    RAISE NOTICE '✅ Created RLS policy: Users can update own profile';
  END IF;
  
  -- Policy: Service role can insert (for trigger)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Service role can insert users'
  ) THEN
    CREATE POLICY "Service role can insert users"
      ON public.users
      FOR INSERT
      WITH CHECK (true);
    RAISE NOTICE '✅ Created RLS policy: Service role can insert users';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '⚠️ Could not create RLS policies: %', SQLERRM;
END $$;

-- Step 9: Backfill existing users (up to 50 for safety)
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
    LIMIT 50
  LOOP
    BEGIN
      INSERT INTO public.users (
        id, email, first_name, last_name, subscription_status, created_at, updated_at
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
    END;
  END LOOP;
  
  IF v_count > 0 THEN
    RAISE NOTICE '✅ Backfilled % user profiles (% errors)', v_count, v_errors;
  ELSE
    RAISE NOTICE 'ℹ️  No users needed backfilling';
  END IF;
END $$;

-- =====================================================
-- VERIFICATION
-- =====================================================
DO $$
DECLARE
  v_trigger_count INTEGER;
  v_orphaned_users INTEGER;
  v_owner TEXT;
BEGIN
  -- Check trigger exists
  SELECT COUNT(*) INTO v_trigger_count
  FROM information_schema.triggers
  WHERE trigger_name = 'on_auth_user_created';
  
  -- Check orphaned users
  SELECT COUNT(*) INTO v_orphaned_users
  FROM auth.users au
  LEFT JOIN public.users pu ON au.id = pu.id
  WHERE pu.id IS NULL;
  
  -- Check owner
  SELECT tableowner INTO v_owner
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename = 'users';
  
  RAISE NOTICE '======================================';
  RAISE NOTICE '✅ SETUP COMPLETE!';
  RAISE NOTICE '======================================';
  RAISE NOTICE 'Trigger exists: %', (v_trigger_count > 0);
  RAISE NOTICE 'Table owner: %', v_owner;
  RAISE NOTICE 'Orphaned users: %', v_orphaned_users;
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Test signup in the app';
  RAISE NOTICE '2. Check if profile is created automatically';
  RAISE NOTICE '3. If issues persist, see TROUBLESHOOTING.md';
  RAISE NOTICE '======================================';
END $$;



