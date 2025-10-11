-- =====================================================
-- USER PROFILES AUTO-CREATION TRIGGER
-- =====================================================
-- Purpose: Automatically create user profiles when users sign up
-- This ensures every auth.users record has a corresponding public.users record
-- Optimized for performance and safety
-- =====================================================

-- Step 1: Ensure users table exists with proper structure
-- =====================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  subscription_status TEXT DEFAULT 'individual' NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  CONSTRAINT chk_subscription_status CHECK (
    subscription_status IN ('individual', 'premium', 'family', 'free')
  )
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_subscription_status ON public.users(subscription_status);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON public.users(created_at);

-- Add comments for documentation
COMMENT ON TABLE public.users IS 'User profiles linked to auth.users';
COMMENT ON COLUMN public.users.subscription_status IS 'User subscription type: individual, premium, family, or free';

-- =====================================================
-- Step 2: Create trigger function (optimized)
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER -- Run with elevated privileges to bypass RLS
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_first_name TEXT;
  v_last_name TEXT;
  v_subscription_status TEXT;
BEGIN
  -- Extract metadata from auth.users
  v_first_name := COALESCE(NEW.raw_user_meta_data->>'first_name', '');
  v_last_name := COALESCE(NEW.raw_user_meta_data->>'last_name', '');
  v_subscription_status := COALESCE(NEW.raw_user_meta_data->>'subscription_status', 'individual');
  
  -- Validate subscription status
  IF v_subscription_status NOT IN ('individual', 'premium', 'family', 'free') THEN
    v_subscription_status := 'individual';
  END IF;
  
  -- Insert user profile (ignore if already exists)
  INSERT INTO public.users (
    id,
    email,
    first_name,
    last_name,
    subscription_status,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    v_first_name,
    v_last_name,
    v_subscription_status,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    first_name = COALESCE(EXCLUDED.first_name, users.first_name),
    last_name = COALESCE(EXCLUDED.last_name, users.last_name),
    updated_at = NOW();
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Failed to create user profile for %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Add function comment
COMMENT ON FUNCTION public.handle_new_user() IS 'Automatically creates user profile when auth user is created';

-- =====================================================
-- Step 3: Create trigger (idempotent)
-- =====================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

COMMENT ON TRIGGER on_auth_user_created ON auth.users IS 'Triggers profile creation for new users';

-- =====================================================
-- Step 4: Row Level Security (RLS) Policies
-- =====================================================

-- Enable RLS on users table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Policy 1: Users can read their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
CREATE POLICY "Users can view own profile"
  ON public.users
  FOR SELECT
  USING (auth.uid() = id);

-- Policy 2: Users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile"
  ON public.users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Policy 3: Service role can insert (for trigger)
DROP POLICY IF EXISTS "Service role can insert users" ON public.users;
CREATE POLICY "Service role can insert users"
  ON public.users
  FOR INSERT
  WITH CHECK (true);

-- Policy 4: Users can read family members
DROP POLICY IF EXISTS "Users can view family members" ON public.users;
CREATE POLICY "Users can view family members"
  ON public.users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.family_members fm1
      WHERE fm1.user_id = auth.uid()
      AND EXISTS (
        SELECT 1 FROM public.family_members fm2
        WHERE fm2.family_id = fm1.family_id
        AND fm2.user_id = public.users.id
      )
    )
  );

-- =====================================================
-- Step 5: Create user_settings table (if not exists)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  font_size TEXT DEFAULT 'medium' NOT NULL,
  theme TEXT DEFAULT 'light' NOT NULL,
  auto_scroll BOOLEAN DEFAULT false NOT NULL,
  notifications_enabled BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  UNIQUE(user_id),
  
  CONSTRAINT chk_font_size CHECK (font_size IN ('small', 'medium', 'large', 'extra-large')),
  CONSTRAINT chk_theme CHECK (theme IN ('light', 'dark', 'auto'))
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON public.user_settings(user_id);

-- RLS Policies for user_settings
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own settings" ON public.user_settings;
CREATE POLICY "Users can view own settings"
  ON public.user_settings
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own settings" ON public.user_settings;
CREATE POLICY "Users can update own settings"
  ON public.user_settings
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own settings" ON public.user_settings;
CREATE POLICY "Users can insert own settings"
  ON public.user_settings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- Step 6: Function to create default settings
-- =====================================================
CREATE OR REPLACE FUNCTION public.create_default_user_settings(p_user_id UUID)
RETURNS VOID
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.user_settings (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Failed to create default settings for user %: %', p_user_id, SQLERRM;
END;
$$;

-- Update trigger function to also create settings
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_first_name TEXT;
  v_last_name TEXT;
  v_subscription_status TEXT;
BEGIN
  -- Extract metadata from auth.users
  v_first_name := COALESCE(NEW.raw_user_meta_data->>'first_name', '');
  v_last_name := COALESCE(NEW.raw_user_meta_data->>'last_name', '');
  v_subscription_status := COALESCE(NEW.raw_user_meta_data->>'subscription_status', 'individual');
  
  -- Validate subscription status
  IF v_subscription_status NOT IN ('individual', 'premium', 'family', 'free') THEN
    v_subscription_status := 'individual';
  END IF;
  
  -- Insert user profile (ignore if already exists)
  INSERT INTO public.users (
    id,
    email,
    first_name,
    last_name,
    subscription_status,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    v_first_name,
    v_last_name,
    v_subscription_status,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    first_name = COALESCE(EXCLUDED.first_name, users.first_name),
    last_name = COALESCE(EXCLUDED.last_name, users.last_name),
    updated_at = NOW();
  
  -- Create default user settings
  PERFORM public.create_default_user_settings(NEW.id);
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Failed to create user profile for %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- =====================================================
-- Step 7: Backfill existing auth users (optional)
-- =====================================================
-- This will create profiles for any existing auth users without profiles
DO $$
DECLARE
  auth_user RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR auth_user IN 
    SELECT au.id, au.email, au.raw_user_meta_data
    FROM auth.users au
    LEFT JOIN public.users pu ON au.id = pu.id
    WHERE pu.id IS NULL
  LOOP
    INSERT INTO public.users (
      id,
      email,
      first_name,
      last_name,
      subscription_status
    )
    VALUES (
      auth_user.id,
      auth_user.email,
      COALESCE(auth_user.raw_user_meta_data->>'first_name', ''),
      COALESCE(auth_user.raw_user_meta_data->>'last_name', ''),
      COALESCE(auth_user.raw_user_meta_data->>'subscription_status', 'individual')
    )
    ON CONFLICT (id) DO NOTHING;
    
    -- Create default settings
    PERFORM public.create_default_user_settings(auth_user.id);
    
    v_count := v_count + 1;
  END LOOP;
  
  RAISE NOTICE 'Backfilled % user profiles', v_count;
END $$;

-- =====================================================
-- Step 8: Grant necessary permissions
-- =====================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO authenticated, anon;

-- Grant permissions on users table
GRANT SELECT, INSERT, UPDATE ON public.users TO authenticated;
GRANT SELECT ON public.users TO anon;

-- Grant permissions on user_settings table
GRANT SELECT, INSERT, UPDATE ON public.user_settings TO authenticated;

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION public.create_default_user_settings(UUID) TO authenticated;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
-- Uncomment these to verify the setup:

-- Check if trigger exists:
-- SELECT * FROM information_schema.triggers 
-- WHERE trigger_name = 'on_auth_user_created';

-- Check if function exists:
-- SELECT * FROM pg_proc 
-- WHERE proname = 'handle_new_user';

-- Check users table structure:
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_name = 'users' AND table_schema = 'public';

-- Check RLS policies:
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
-- FROM pg_policies
-- WHERE tablename = 'users';

-- =====================================================
-- NOTES
-- =====================================================
-- 1. This script is idempotent - safe to run multiple times
-- 2. Uses ON CONFLICT to prevent duplicate entries
-- 3. SECURITY DEFINER bypasses RLS for trigger function
-- 4. Includes error handling to prevent auth failures
-- 5. Automatically creates user_settings for each user
-- 6. Backfills existing auth users without profiles
-- 7. Optimized with proper indexes
-- 8. Includes comprehensive RLS policies

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '✅ User profiles trigger setup completed successfully!';
  RAISE NOTICE 'ℹ️  New users will automatically get profiles and settings';
  RAISE NOTICE 'ℹ️  Existing auth users have been backfilled';
END $$;



