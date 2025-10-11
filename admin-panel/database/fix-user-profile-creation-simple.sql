/**
 * Fix User Profile Creation - Simple Version
 * 
 * This script only adds the trigger function without modifying existing policies
 * Run this in Supabase SQL Editor as postgres user
 */

-- ============================================
-- 1. Create or Replace Trigger Function
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert user profile
  INSERT INTO public.users (
    id,
    email,
    first_name,
    last_name,
    subscription_status,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'subscription_status', 'individual'),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING; -- Prevent errors if profile already exists

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the signup
    RAISE WARNING 'Error creating user profile: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- ============================================
-- 2. Create Trigger if Not Exists
-- ============================================

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- 3. Create Missing Profiles for Existing Users
-- ============================================

-- If a user exists in auth.users but not in public.users, this will create their profile
INSERT INTO public.users (
  id, 
  email, 
  first_name, 
  last_name, 
  subscription_status,
  created_at,
  updated_at
)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'first_name', ''),
  COALESCE(au.raw_user_meta_data->>'last_name', ''),
  COALESCE(au.raw_user_meta_data->>'subscription_status', 'individual'),
  au.created_at,
  NOW()
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Check if trigger exists
SELECT 
  'Trigger Status' as check_type,
  CASE WHEN COUNT(*) > 0 THEN '✅ Trigger exists' ELSE '❌ Trigger missing' END as status
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- Count auth users vs public users (should match)
SELECT 
  'User Count Check' as check_type,
  COUNT(*) as auth_users,
  (SELECT COUNT(*) FROM public.users) as public_users,
  CASE 
    WHEN COUNT(*) = (SELECT COUNT(*) FROM public.users) 
    THEN '✅ Counts match'
    ELSE '⚠️ Mismatch - some profiles missing'
  END as status
FROM auth.users;

-- Find orphaned auth users (users without profiles)
SELECT 
  '⚠️ Orphaned Users' as issue,
  COUNT(*) as count,
  STRING_AGG(au.email, ', ') as emails
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL;

COMMENT ON FUNCTION public.handle_new_user IS 'Automatically creates user profile when auth user is created';

