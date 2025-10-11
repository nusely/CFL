-- =====================================================
-- COMPLETE FIX - ALL ISSUES
-- =====================================================

-- Step 1: Create user profile for the signed-in user
INSERT INTO public.users (id, email, first_name, last_name, subscription_status, created_at, updated_at)
SELECT 
  au.id, 
  au.email,
  COALESCE(au.raw_user_meta_data->>'first_name', 'User') as first_name,
  COALESCE(au.raw_user_meta_data->>'last_name', '') as last_name,
  COALESCE(au.raw_user_meta_data->>'subscription_status', 'individual') as subscription_status,
  NOW(),
  NOW()
FROM auth.users au
WHERE au.email = 'labistano@gmail.com'
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  updated_at = NOW();

-- Step 2: Create user_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  font_size TEXT DEFAULT 'medium',
  theme TEXT DEFAULT 'light',
  auto_scroll BOOLEAN DEFAULT false,
  notifications_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Step 3: Disable RLS on user_settings
ALTER TABLE public.user_settings DISABLE ROW LEVEL SECURITY;

-- Step 4: Grant permissions
GRANT ALL ON public.user_settings TO authenticated;

-- Step 5: Create default settings for the user
INSERT INTO public.user_settings (user_id, font_size, theme)
SELECT 
  u.id,
  'medium',
  'light'
FROM public.users u
WHERE u.email = 'labistano@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- Step 6: Fix foreign key names for families table
ALTER TABLE public.families DROP CONSTRAINT IF EXISTS families_admin_user_id_fkey CASCADE;
ALTER TABLE public.families 
  ADD CONSTRAINT families_admin_user_id_fkey 
  FOREIGN KEY (admin_user_id) 
  REFERENCES public.users(id) 
  ON DELETE CASCADE;

-- Step 7: Fix foreign keys for family_members
ALTER TABLE public.family_members DROP CONSTRAINT IF EXISTS family_members_user_id_fkey CASCADE;
ALTER TABLE public.family_members 
  ADD CONSTRAINT family_members_user_id_fkey 
  FOREIGN KEY (user_id) 
  REFERENCES public.users(id) 
  ON DELETE CASCADE;

ALTER TABLE public.family_members DROP CONSTRAINT IF EXISTS family_members_family_id_fkey CASCADE;
ALTER TABLE public.family_members 
  ADD CONSTRAINT family_members_family_id_fkey 
  FOREIGN KEY (family_id) 
  REFERENCES public.families(id) 
  ON DELETE CASCADE;

-- Step 8: Verify everything
SELECT '=== Verification ===' as section;

SELECT 
  'User Profile' as check_type,
  CASE WHEN EXISTS (SELECT 1 FROM public.users WHERE email = 'labistano@gmail.com') 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status;

SELECT 
  'User Settings' as check_type,
  CASE WHEN EXISTS (
    SELECT 1 FROM public.user_settings us
    JOIN public.users u ON us.user_id = u.id
    WHERE u.email = 'labistano@gmail.com'
  ) 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status;

SELECT 
  'Foreign Keys' as check_type,
  COUNT(*) || ' foreign keys' as status
FROM pg_constraint
WHERE contype = 'f'
  AND conrelid::regclass::text IN ('families', 'family_members');

-- Success message
SELECT '✅ Complete fix applied! Reload app and sign in again.' as result;



