-- ================================================
-- Activate User Account: innocentcoffie@gmail.com
-- ================================================
-- Run this in Supabase SQL Editor to activate the user

-- Step 1: Find the user
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at,
  last_sign_in_at
FROM auth.users
WHERE email = 'innocentcoffie@gmail.com';

-- Step 2: Activate the user by confirming email
UPDATE auth.users
SET 
  email_confirmed_at = NOW(),
  updated_at = NOW()
WHERE email = 'innocentcoffie@gmail.com'
AND email_confirmed_at IS NULL;

-- Step 3: Verify the update
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at,
  last_sign_in_at,
  CASE 
    WHEN email_confirmed_at IS NOT NULL THEN '✅ ACTIVE'
    ELSE '❌ NOT ACTIVE'
  END as status
FROM auth.users
WHERE email = 'innocentcoffie@gmail.com';

-- Step 4: Check if user profile exists in public.users
SELECT 
  id,
  email,
  subscription_type,
  subscription_status,
  created_at
FROM public.users
WHERE email = 'innocentcoffie@gmail.com';

-- Step 5: If no profile exists, create one (optional - usually auto-created by trigger)
INSERT INTO public.users (id, email, subscription_type, subscription_status, created_at)
SELECT 
  id,
  email,
  'individual' as subscription_type,
  'active' as subscription_status,
  NOW() as created_at
FROM auth.users
WHERE email = 'innocentcoffie@gmail.com'
AND NOT EXISTS (
  SELECT 1 FROM public.users WHERE email = 'innocentcoffie@gmail.com'
);

-- Step 6: Final verification
DO $$
DECLARE
  user_exists BOOLEAN;
  user_confirmed BOOLEAN;
  user_id_var UUID;
BEGIN
  -- Check if user exists and is confirmed
  SELECT 
    id,
    email_confirmed_at IS NOT NULL
  INTO 
    user_id_var,
    user_confirmed
  FROM auth.users
  WHERE email = 'innocentcoffie@gmail.com';

  IF user_id_var IS NULL THEN
    RAISE NOTICE '❌ User innocentcoffie@gmail.com not found!';
  ELSIF user_confirmed THEN
    RAISE NOTICE '✅ SUCCESS: innocentcoffie@gmail.com is now ACTIVE';
    RAISE NOTICE 'User ID: %', user_id_var;
    RAISE NOTICE 'User can now sign in without email verification';
  ELSE
    RAISE NOTICE '⚠️  User found but email still not confirmed';
  END IF;
END $$;

