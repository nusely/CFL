-- =====================================================
-- FIX FAMILY TABLES FOREIGN KEY ISSUES
-- =====================================================
-- Problem: families and family_members tables reference auth.users
-- Solution: They should reference public.users instead
-- =====================================================

-- Step 1: Drop existing foreign key constraints
ALTER TABLE IF EXISTS public.families
DROP CONSTRAINT IF EXISTS families_admin_user_id_fkey;

ALTER TABLE IF EXISTS public.family_members
DROP CONSTRAINT IF EXISTS family_members_user_id_fkey;

ALTER TABLE IF EXISTS public.family_invitations
DROP CONSTRAINT IF EXISTS family_invitations_inviter_user_id_fkey,
DROP CONSTRAINT IF EXISTS family_invitations_invitee_user_id_fkey;

-- Step 2: Re-add foreign keys pointing to public.users
ALTER TABLE public.families
ADD CONSTRAINT families_admin_user_id_fkey 
FOREIGN KEY (admin_user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.family_members
ADD CONSTRAINT family_members_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.family_invitations
ADD CONSTRAINT family_invitations_inviter_user_id_fkey 
FOREIGN KEY (inviter_user_id) REFERENCES public.users(id) ON DELETE CASCADE,
ADD CONSTRAINT family_invitations_invitee_user_id_fkey 
FOREIGN KEY (invitee_user_id) REFERENCES public.users(id) ON DELETE SET NULL;

-- Step 3: Fix subscription_status default value
-- Change from 'free' to 'family'
ALTER TABLE public.families 
ALTER COLUMN subscription_status SET DEFAULT 'family';

-- Update any existing rows with 'free' to 'family'
UPDATE public.families 
SET subscription_status = 'family'
WHERE subscription_status = 'free';

-- Step 4: Add CHECK constraint for subscription_status
ALTER TABLE public.families
DROP CONSTRAINT IF EXISTS families_subscription_status_check;

ALTER TABLE public.families
ADD CONSTRAINT families_subscription_status_check 
CHECK (subscription_status IN ('family', 'active', 'cancelled', 'expired'));

-- Step 5: Verify the changes
SELECT 
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('families', 'family_members', 'family_invitations')
ORDER BY tc.table_name, kcu.column_name;

-- Step 6: Check if there are any orphaned records
SELECT 'Checking for orphaned family records...' as status;

-- Families without matching user profiles
SELECT 
  f.id as family_id,
  f.name as family_name,
  f.admin_user_id,
  'Family admin user not found in public.users' as issue
FROM public.families f
LEFT JOIN public.users u ON u.id = f.admin_user_id
WHERE u.id IS NULL;

-- Family members without matching user profiles
SELECT 
  fm.id as membership_id,
  fm.user_id,
  'Family member user not found in public.users' as issue
FROM public.family_members fm
LEFT JOIN public.users u ON u.id = fm.user_id
WHERE u.id IS NULL;

-- =====================================================
-- CLEANUP (Optional)
-- Delete orphaned records if any exist
-- =====================================================
-- CAUTION: Uncomment only if you want to delete orphaned data

/*
DELETE FROM public.families
WHERE admin_user_id NOT IN (SELECT id FROM public.users);

DELETE FROM public.family_members
WHERE user_id NOT IN (SELECT id FROM public.users);
*/

-- =====================================================
-- COMPLETE
-- =====================================================
SELECT 'Family tables foreign keys fixed successfully!' as status;

