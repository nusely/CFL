-- =====================================================
-- SETUP TRIGGER ONLY (NO TABLE MODIFICATIONS)
-- =====================================================
-- This script ONLY creates the trigger function and trigger
-- It does NOT modify any tables, so no ownership issues
-- Run as: postgres role in Supabase SQL Editor
-- =====================================================

-- Create the trigger function with SECURITY DEFINER
-- This makes it run with postgres privileges, bypassing table ownership
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER -- KEY: This makes the function run with creator's permissions
SET search_path = public, pg_temp -- Security: prevent schema injection
AS $$
BEGIN
  -- Try to insert user profile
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
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
      COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
      COALESCE(NEW.raw_user_meta_data->>'subscription_status', 'individual'),
      NOW(),
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      updated_at = NOW();
  EXCEPTION
    WHEN OTHERS THEN
      -- Log error but don't fail user creation
      RAISE WARNING 'Could not create profile for user %: %', NEW.id, SQLERRM;
  END;
  
  RETURN NEW;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, authenticated, service_role;

-- Drop old trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Verification
DO $$
DECLARE
  v_trigger_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'on_auth_user_created'
  ) INTO v_trigger_exists;
  
  IF v_trigger_exists THEN
    RAISE NOTICE '✅ SUCCESS! Trigger created and ready to use.';
    RAISE NOTICE '';
    RAISE NOTICE 'What happens now:';
    RAISE NOTICE '1. When a user signs up, the trigger will fire';
    RAISE NOTICE '2. The trigger function runs with YOUR permissions (postgres)';
    RAISE NOTICE '3. Profile will be created automatically';
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Test signup in your app';
    RAISE NOTICE '2. Check: SELECT * FROM public.users ORDER BY created_at DESC LIMIT 5;';
  ELSE
    RAISE WARNING '❌ Trigger was not created. Check for errors above.';
  END IF;
END $$;



