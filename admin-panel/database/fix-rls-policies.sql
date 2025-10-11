-- =====================================================
-- FIX RLS POLICIES FOR USER SIGNUP
-- =====================================================
-- The issue: RLS blocks INSERT during signup because user isn't authenticated yet
-- Solution: Allow authenticated users to insert their own profile
-- =====================================================

-- Step 1: Check current RLS status
SELECT 
  tablename,
  rowsecurity as rls_enabled,
  (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'users') as policy_count
FROM pg_tables
WHERE tablename = 'users' AND schemaname = 'public';

-- Step 2: Drop old conflicting policies
DROP POLICY IF EXISTS "Service role can insert users" ON public.users;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.users;

-- Step 3: Create proper RLS policies

-- Policy 1: Allow users to insert their OWN profile during signup
CREATE POLICY "Users can insert own profile"
  ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Policy 2: Users can view their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
CREATE POLICY "Users can view own profile"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Policy 3: Users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile"
  ON public.users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Policy 4: Allow service_role to do anything (for admin panel)
CREATE POLICY "Service role full access"
  ON public.users
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Step 4: Ensure RLS is enabled
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Step 5: Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE ON public.users TO authenticated;
GRANT ALL ON public.users TO service_role;

-- Step 6: Show current policies
SELECT 
  '✅ Current RLS Policies:' as status,
  policyname,
  cmd,
  roles::text,
  qual as using_expression,
  with_check as check_expression
FROM pg_policies
WHERE tablename = 'users';

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================
SELECT '✅ RLS policies fixed! Try signup now.' as result;



