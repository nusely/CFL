-- Session Security System
-- Prevents account sharing by requiring verification codes when active session exists

-- ============================================
-- 1. USER SESSIONS TABLE
-- ============================================
-- Tracks active sessions per user (one session per user)
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  device_id TEXT NOT NULL,
  device_name TEXT,
  device_model TEXT,
  os_version TEXT,
  app_version TEXT,
  ip_address TEXT,
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_user_session UNIQUE(user_id)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON public.user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_last_active ON public.user_sessions(last_active);

-- RLS Policies
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- Users can view their own sessions
CREATE POLICY "Users can view own sessions"
  ON public.user_sessions FOR SELECT
  USING (auth.uid() = user_id);

-- Users can delete their own sessions (logout)
CREATE POLICY "Users can delete own sessions"
  ON public.user_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- Service role can manage all sessions
CREATE POLICY "Service role can manage sessions"
  ON public.user_sessions FOR ALL
  USING (auth.role() = 'service_role');

COMMENT ON TABLE public.user_sessions IS 'Tracks active user sessions - one per user to prevent account sharing';

-- ============================================
-- 2. VERIFICATION CODES TABLE
-- ============================================
-- Stores verification codes sent via email
CREATE TABLE IF NOT EXISTS public.verification_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  email TEXT NOT NULL,
  code TEXT NOT NULL,
  purpose TEXT DEFAULT 'login_verification' NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used BOOLEAN DEFAULT false NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE,
  device_info JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Index for fast code lookups
CREATE INDEX IF NOT EXISTS idx_verification_codes_user_id ON public.verification_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_verification_codes_code ON public.verification_codes(code);
CREATE INDEX IF NOT EXISTS idx_verification_codes_expires_at ON public.verification_codes(expires_at);

-- RLS Policies
ALTER TABLE public.verification_codes ENABLE ROW LEVEL SECURITY;

-- Service role can manage all codes
CREATE POLICY "Service role can manage verification codes"
  ON public.verification_codes FOR ALL
  USING (auth.role() = 'service_role');

-- Users can view their own codes (for debugging)
CREATE POLICY "Users can view own verification codes"
  ON public.verification_codes FOR SELECT
  USING (auth.uid() = user_id);

COMMENT ON TABLE public.verification_codes IS 'Stores verification codes for login security';

-- ============================================
-- 3. AUTO-CLEANUP FUNCTION
-- ============================================
-- Automatically delete expired verification codes
CREATE OR REPLACE FUNCTION cleanup_expired_verification_codes()
RETURNS void AS $$
BEGIN
  DELETE FROM public.verification_codes
  WHERE expires_at < NOW() - INTERVAL '1 day';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 4. HELPER FUNCTIONS
-- ============================================

-- Generate random 6-digit verification code
CREATE OR REPLACE FUNCTION generate_verification_code()
RETURNS TEXT AS $$
BEGIN
  RETURN LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
END;
$$ LANGUAGE plpgsql;

-- Check if user has active session
CREATE OR REPLACE FUNCTION has_active_session(p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_sessions
    WHERE user_id = p_user_id
    AND last_active > NOW() - INTERVAL '24 hours'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 5. GRANT PERMISSIONS
-- ============================================
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_sessions TO authenticated;
GRANT SELECT ON public.verification_codes TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_verification_codes() TO service_role;
GRANT EXECUTE ON FUNCTION generate_verification_code() TO service_role;
GRANT EXECUTE ON FUNCTION has_active_session(UUID) TO authenticated;

-- ============================================
-- VERIFICATION
-- ============================================
DO $$
BEGIN
  RAISE NOTICE 'Session security tables created successfully!';
  RAISE NOTICE 'Tables: user_sessions, verification_codes';
  RAISE NOTICE 'Functions: cleanup_expired_verification_codes, generate_verification_code, has_active_session';
END $$;

