-- =====================================================
-- FIX FOREIGN KEY RELATIONSHIPS
-- =====================================================
-- The issue: PostgREST can't find the relationship between families and users
-- Solution: Ensure foreign keys exist and are properly named
-- =====================================================

-- Step 1: Check current foreign keys
SELECT
  '=== Current Foreign Keys ===' as section,
  conname as constraint_name,
  conrelid::regclass as table_name,
  confrelid::regclass as referenced_table,
  a.attname as column_name,
  af.attname as referenced_column
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE c.contype = 'f'
  AND conrelid::regclass::text IN ('families', 'family_members', 'family_invitations');

-- Step 2: Drop and recreate foreign keys with proper names
-- This ensures PostgREST can find them

-- Drop existing foreign keys if they exist
ALTER TABLE public.families DROP CONSTRAINT IF EXISTS families_admin_user_id_fkey CASCADE;
ALTER TABLE public.families DROP CONSTRAINT IF EXISTS fk_families_admin CASCADE;

ALTER TABLE public.family_members DROP CONSTRAINT IF EXISTS family_members_family_id_fkey CASCADE;
ALTER TABLE public.family_members DROP CONSTRAINT IF EXISTS family_members_user_id_fkey CASCADE;
ALTER TABLE public.family_members DROP CONSTRAINT IF EXISTS fk_family_members_family CASCADE;
ALTER TABLE public.family_members DROP CONSTRAINT IF EXISTS fk_family_members_user CASCADE;

ALTER TABLE public.family_invitations DROP CONSTRAINT IF EXISTS family_invitations_family_id_fkey CASCADE;
ALTER TABLE public.family_invitations DROP CONSTRAINT IF EXISTS family_invitations_inviter_id_fkey CASCADE;
ALTER TABLE public.family_invitations DROP CONSTRAINT IF EXISTS fk_family_invitations_family CASCADE;
ALTER TABLE public.family_invitations DROP CONSTRAINT IF EXISTS fk_family_invitations_inviter CASCADE;

-- Step 3: Recreate foreign keys with standard names
-- families table
ALTER TABLE public.families
  ADD CONSTRAINT families_admin_user_id_fkey 
  FOREIGN KEY (admin_user_id) 
  REFERENCES public.users(id) 
  ON DELETE CASCADE;

-- family_members table
ALTER TABLE public.family_members
  ADD CONSTRAINT family_members_family_id_fkey 
  FOREIGN KEY (family_id) 
  REFERENCES public.families(id) 
  ON DELETE CASCADE;

ALTER TABLE public.family_members
  ADD CONSTRAINT family_members_user_id_fkey 
  FOREIGN KEY (user_id) 
  REFERENCES public.users(id) 
  ON DELETE CASCADE;

-- family_invitations table
ALTER TABLE public.family_invitations
  ADD CONSTRAINT family_invitations_family_id_fkey 
  FOREIGN KEY (family_id) 
  REFERENCES public.families(id) 
  ON DELETE CASCADE;

ALTER TABLE public.family_invitations
  ADD CONSTRAINT family_invitations_inviter_id_fkey 
  FOREIGN KEY (inviter_id) 
  REFERENCES public.users(id) 
  ON DELETE CASCADE;

-- Step 4: Verify foreign keys were created
SELECT
  '=== Foreign Keys After Fix ===' as section,
  conname as constraint_name,
  conrelid::regclass as table_name,
  confrelid::regclass as referenced_table
FROM pg_constraint
WHERE contype = 'f'
  AND conrelid::regclass::text IN ('families', 'family_members', 'family_invitations')
ORDER BY conrelid::regclass::text, conname;

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================
SELECT '✅ Foreign keys fixed! Reload app and try again.' as result;



