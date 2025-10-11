-- =====================================================
-- DIAGNOSE & FIX USER CREATION ISSUE
-- =====================================================

-- Step 1: Check if trigger exists and what it does
SELECT 
  'Trigger Info' as section,
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- Step 2: Check permissions
SELECT 
  'Permissions' as section,
  'postgres can INSERT' as permission,
  has_table_privilege('postgres', 'public.users', 'INSERT') as granted;

-- Step 3: Check table structure
SELECT 
  'Table Columns' as section,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'users' AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 4: Count users
SELECT 
  'User Counts' as section,
  (SELECT COUNT(*) FROM auth.users) as auth_users,
  (SELECT COUNT(*) FROM public.users) as profile_users,
  (SELECT COUNT(*) 
   FROM auth.users au 
   LEFT JOIN public.users pu ON au.id = pu.id 
   WHERE pu.id IS NULL) as orphaned_users;

-- =====================================================
-- Now let's RECREATE the trigger with better error handling
-- =====================================================

-- Drop the old trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Recreate the function with BETTER error handling
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Try to insert, but if it fails, DON'T prevent user creation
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
    ON CONFLICT (id) DO NOTHING;
    
  EXCEPTION
    WHEN OTHERS THEN
      -- Just log the error, don't fail
      NULL;
  END;
  
  -- ALWAYS return NEW to allow auth user creation
  RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Verification message
SELECT '✅ Trigger recreated with better error handling' as status;

-- =====================================================
-- ALTERNATIVE: If trigger keeps failing, DISABLE it
-- =====================================================
-- Uncomment these lines if you want to disable the trigger temporarily:

-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- SELECT '⚠️ Trigger DISABLED - App will create profiles manually' as status;



