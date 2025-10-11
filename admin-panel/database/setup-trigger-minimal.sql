-- =====================================================
-- MINIMAL USER PROFILES TRIGGER
-- =====================================================
-- This is the absolute minimal version that requires the least permissions
-- Run this in: Supabase Dashboard → SQL Editor (NOT Table Editor)
-- =====================================================

-- Create trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Simple insert with error handling
  INSERT INTO public.users (
    id, email, first_name, last_name, subscription_status, created_at, updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'subscription_status', 'individual'),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NEW;
END;
$$;

-- Drop old trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Success message
DO $$ 
BEGIN 
  RAISE NOTICE '✅ Trigger created successfully!';
END $$;



