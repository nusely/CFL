-- ================================================
-- Activate Any User Account (Generic Script)
-- ================================================
-- Run this in Supabase SQL Editor to activate any user
-- USAGE: Replace 'user@example.com' with the actual email

-- ⚠️  REPLACE THIS EMAIL WITH THE USER YOU WANT TO ACTIVATE ⚠️
DO $$
DECLARE
  target_email TEXT := 'user@example.com'; -- ← CHANGE THIS
  user_id_var UUID;
  user_confirmed BOOLEAN;
  profile_exists BOOLEAN;
BEGIN
  RAISE NOTICE '================================================';
  RAISE NOTICE 'ACTIVATING USER: %', target_email;
  RAISE NOTICE '================================================';
  
  -- Step 1: Check if user exists
  SELECT 
    id,
    email_confirmed_at IS NOT NULL
  INTO 
    user_id_var,
    user_confirmed
  FROM auth.users
  WHERE email = target_email;

  IF user_id_var IS NULL THEN
    RAISE NOTICE '❌ ERROR: User % not found in auth.users!', target_email;
    RAISE NOTICE 'User must sign up first before activation.';
    RETURN;
  END IF;

  RAISE NOTICE '✅ User found: %', user_id_var;
  
  -- Step 2: Check current status
  IF user_confirmed THEN
    RAISE NOTICE '✅ User is already active (email already confirmed)';
  ELSE
    RAISE NOTICE '⏳ Activating user (confirming email)...';
    
    -- Activate the user
    UPDATE auth.users
    SET 
      email_confirmed_at = NOW(),
      updated_at = NOW()
    WHERE id = user_id_var;
    
    RAISE NOTICE '✅ Email confirmed!';
  END IF;
  
  -- Step 3: Check if profile exists
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = user_id_var
  ) INTO profile_exists;
  
  IF NOT profile_exists THEN
    RAISE NOTICE '⏳ Creating user profile in public.users...';
    
    INSERT INTO public.users (id, email, subscription_type, subscription_status, created_at)
    VALUES (
      user_id_var,
      target_email,
      'individual',
      'active',
      NOW()
    );
    
    RAISE NOTICE '✅ User profile created!';
  ELSE
    RAISE NOTICE '✅ User profile already exists';
  END IF;
  
  -- Step 4: Final summary
  RAISE NOTICE '================================================';
  RAISE NOTICE 'ACTIVATION COMPLETE FOR: %', target_email;
  RAISE NOTICE 'User ID: %', user_id_var;
  RAISE NOTICE 'Status: ACTIVE ✅';
  RAISE NOTICE 'User can now sign in without email verification';
  RAISE NOTICE '================================================';
  
END $$;

-- Verify the activation
SELECT 
  'Verification Results' as check_name,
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
WHERE email = 'user@example.com'; -- ← CHANGE THIS TO MATCH

-- Check profile
SELECT 
  'Profile Check' as check_name,
  id,
  email,
  subscription_type,
  subscription_status,
  created_at
FROM public.users
WHERE email = 'user@example.com'; -- ← CHANGE THIS TO MATCH



