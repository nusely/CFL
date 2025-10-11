-- Fix RLS Policies for user_sessions
-- Allow users to INSERT their own sessions

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "Users can view own sessions" ON public.user_sessions;
DROP POLICY IF EXISTS "Users can delete own sessions" ON public.user_sessions;
DROP POLICY IF EXISTS "Service role can manage sessions" ON public.user_sessions;

-- 1. Users can INSERT their own sessions (needed for login)
CREATE POLICY "Users can insert own sessions"
  ON public.user_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 2. Users can view their own sessions
CREATE POLICY "Users can view own sessions"
  ON public.user_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. Users can update their own sessions (for last_active timestamp)
CREATE POLICY "Users can update own sessions"
  ON public.user_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Users can delete their own sessions (logout)
CREATE POLICY "Users can delete own sessions"
  ON public.user_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 5. Service role can manage all sessions
CREATE POLICY "Service role can manage sessions"
  ON public.user_sessions FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Also fix verification_codes table - add INSERT policy
DROP POLICY IF EXISTS "Users can view own verification codes" ON public.verification_codes;
DROP POLICY IF EXISTS "Service role can manage verification codes" ON public.verification_codes;

-- Users can view their own codes
CREATE POLICY "Users can view own verification codes"
  ON public.verification_codes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Service role can do everything (for API routes)
CREATE POLICY "Service role can manage verification codes"
  ON public.verification_codes FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Verification message
DO $$
BEGIN
  RAISE NOTICE '✅ RLS policies fixed!';
  RAISE NOTICE 'user_sessions: Users can now INSERT, SELECT, UPDATE, DELETE their own sessions';
  RAISE NOTICE 'verification_codes: Service role can manage all codes';
END $$;



