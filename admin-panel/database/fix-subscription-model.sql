-- Fix subscription model to match business requirements
-- 3 tiers: guest (not logged in), individual (logged in), family (logged in + family)

-- ====================
-- STEP 1: Drop old constraint
-- ====================

-- Find and drop the existing subscription_status constraint
DO $$ 
DECLARE
    constraint_name_var TEXT;
BEGIN
    -- Find the constraint name
    SELECT constraint_name INTO constraint_name_var
    FROM information_schema.check_constraints
    WHERE constraint_schema = 'public'
      AND constraint_name LIKE '%subscription%'
    LIMIT 1;
    
    -- Drop if exists
    IF constraint_name_var IS NOT NULL THEN
        EXECUTE format('ALTER TABLE users DROP CONSTRAINT IF EXISTS %I', constraint_name_var);
        RAISE NOTICE 'Dropped constraint: %', constraint_name_var;
    END IF;
END $$;

-- ====================
-- STEP 2: Update existing users FIRST (before adding constraint)
-- ====================

-- All logged-in users should be 'individual' by default
-- Update any 'free' or 'premium' users to 'individual'
UPDATE users 
SET subscription_status = 'individual'
WHERE subscription_status IN ('free', 'premium')
  OR subscription_status IS NULL
  OR subscription_status NOT IN ('guest', 'individual', 'family');

-- Show what was updated
SELECT 
  'Updated existing users' as action,
  COUNT(*) as count
FROM users
WHERE subscription_status = 'individual';

-- ====================
-- STEP 3: Add new constraint with correct values
-- ====================

ALTER TABLE users 
ADD CONSTRAINT users_subscription_status_check 
CHECK (subscription_status IN ('guest', 'individual', 'family'));

-- ====================
-- STEP 4: Create missing profiles with correct status
-- ====================

INSERT INTO users (id, email, first_name, last_name, subscription_status, created_at, updated_at)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'first_name', SPLIT_PART(au.email, '@', 1)) as first_name,
  COALESCE(au.raw_user_meta_data->>'last_name', '') as last_name,
  'individual' as subscription_status, -- Logged-in users get full access
  au.created_at,
  NOW() as updated_at
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
WHERE u.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- ====================
-- STEP 5: Update the auto-profile trigger
-- ====================

CREATE OR REPLACE FUNCTION public.create_user_profile()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert a new profile for logged-in users
  -- Default to 'individual' (full access)
  INSERT INTO public.users (id, email, first_name, last_name, subscription_status, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    'individual', -- Full access for logged-in users
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ====================
-- STEP 6: Verify everything
-- ====================

-- Show the new constraint
SELECT 
  constraint_name,
  check_clause
FROM information_schema.check_constraints
WHERE constraint_schema = 'public'
  AND constraint_name LIKE '%subscription%';

-- Show all users with their subscription status
SELECT 
  email,
  first_name,
  last_name,
  subscription_status,
  created_at
FROM users
ORDER BY created_at DESC
LIMIT 10;

-- Count users by subscription type
SELECT 
  subscription_status,
  COUNT(*) as user_count
FROM users
GROUP BY subscription_status
ORDER BY user_count DESC;
