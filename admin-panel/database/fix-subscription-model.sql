-- =====================================================
-- FIX SUBSCRIPTION MODEL
-- Remove 'free', keep: individual, premium, family
-- =====================================================

-- Step 1: Drop the old restrictive constraint
ALTER TABLE public.users 
DROP CONSTRAINT IF EXISTS users_subscription_status_check;

-- Step 2: Add updated constraint with correct values
ALTER TABLE public.users 
ADD CONSTRAINT users_subscription_status_check 
CHECK (subscription_status IN ('individual', 'premium', 'family'));

-- Step 3: Update any existing 'free' users to 'individual'
UPDATE public.users 
SET subscription_status = 'individual'
WHERE subscription_status = 'free';

-- Step 4: Verify the constraint
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'public.users'::regclass
  AND conname = 'users_subscription_status_check';

-- Step 5: Check current user subscription statuses
SELECT 
  subscription_status,
  COUNT(*) as user_count
FROM public.users
GROUP BY subscription_status
ORDER BY subscription_status;

-- Step 6: Verify all auth users have profiles
SELECT 
  COUNT(au.id) as total_auth_users,
  COUNT(pu.id) as total_profiles,
  COUNT(au.id) - COUNT(pu.id) as missing_profiles
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id;

-- Step 7: Create missing profiles (if any)
INSERT INTO public.users (id, email, first_name, last_name, subscription_status, created_at, updated_at)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'first_name', 'User') as first_name,
  COALESCE(au.raw_user_meta_data->>'last_name', '') as last_name,
  COALESCE(au.raw_user_meta_data->>'subscription_status', 'individual') as subscription_status,
  au.created_at,
  NOW()
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL
  AND au.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- Step 8: Final verification
SELECT 
  'All users now have profiles' as status,
  COUNT(*) as profile_count
FROM public.users;

-- =====================================================
-- SUBSCRIPTION MODEL SUMMARY
-- =====================================================
-- 
-- Guest (No account):
--   - FREE
--   - 50 hymns, 10 audio samples
--   - All features (favorites, playlists) - local only
--   - No Featured Hymn, no Hymn of the Day
--
-- Individual:
--   - $1.99/month
--   - All hymns (600+), unlimited audio
--   - All features + cloud sync
--   - Featured Hymn, Hymn of the Day
--
-- Family:
--   - $9.99/month
--   - All features (same as Individual)
--   - Up to 6 family members
--
-- Premium:
--   - FREE (manual grant only)
--   - For app owner/admin
--   - All features + admin panel access
-- =====================================================

COMMENT ON CONSTRAINT users_subscription_status_check ON public.users IS 
'Subscription status: individual ($1.99/mo), premium (owner/admin), family ($9.99/mo). No free tier - guests use app without account.';



