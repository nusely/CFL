-- ================================================
-- FINAL FIX: Create Interactions Table with Correct Types
-- ================================================

-- First, let's check what the hymns table actually uses
DO $$
DECLARE
    hymn_id_type TEXT;
    user_id_type TEXT;
BEGIN
    -- Check hymns.id type
    SELECT data_type INTO hymn_id_type
    FROM information_schema.columns
    WHERE table_name = 'hymns' 
    AND column_name = 'id'
    AND table_schema = 'public';
    
    -- Check users.id type  
    SELECT data_type INTO user_id_type
    FROM information_schema.columns
    WHERE table_name = 'users' 
    AND column_name = 'id'
    AND table_schema = 'public';
    
    RAISE NOTICE 'Hymns ID type: %', hymn_id_type;
    RAISE NOTICE 'Users ID type: %', user_id_type;
END $$;

-- Drop existing table completely
DROP TABLE IF EXISTS public.user_hymn_interactions CASCADE;

-- Create table with flexible approach - let's try INTEGER first
CREATE TABLE public.user_hymn_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hymn_id INTEGER NOT NULL,  -- We'll add the foreign key after testing
  action_type TEXT NOT NULL CHECK (action_type IN ('play', 'download', 'favorite', 'view')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Try to add foreign key constraint
DO $$
BEGIN
    -- Try INTEGER foreign key first
    ALTER TABLE public.user_hymn_interactions 
    ADD CONSTRAINT fk_user_hymn_interactions_hymn_id 
    FOREIGN KEY (hymn_id) REFERENCES public.hymns(id) ON DELETE CASCADE;
    
    RAISE NOTICE '✅ Successfully added INTEGER foreign key to hymns';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ INTEGER foreign key failed: %', SQLERRM;
        
        -- Drop the table and recreate with UUID
        DROP TABLE public.user_hymn_interactions CASCADE;
        
        CREATE TABLE public.user_hymn_interactions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          hymn_id UUID NOT NULL REFERENCES public.hymns(id) ON DELETE CASCADE,
          action_type TEXT NOT NULL CHECK (action_type IN ('play', 'download', 'favorite', 'view')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          metadata JSONB DEFAULT '{}'::jsonb
        );
        
        RAISE NOTICE '✅ Created table with UUID foreign key to hymns';
END $$;

-- Create indexes
CREATE INDEX idx_user_hymn_interactions_user_id ON public.user_hymn_interactions(user_id);
CREATE INDEX idx_user_hymn_interactions_hymn_id ON public.user_hymn_interactions(hymn_id);
CREATE INDEX idx_user_hymn_interactions_action_type ON public.user_hymn_interactions(action_type);
CREATE INDEX idx_user_hymn_interactions_created_at ON public.user_hymn_interactions(created_at DESC);

-- Enable RLS
ALTER TABLE public.user_hymn_interactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can insert their own interactions"
  ON public.user_hymn_interactions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own interactions"
  ON public.user_hymn_interactions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all interactions"
  ON public.user_hymn_interactions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Service role can do anything"
  ON public.user_hymn_interactions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Grant permissions
GRANT SELECT, INSERT ON public.user_hymn_interactions TO authenticated;
GRANT ALL ON public.user_hymn_interactions TO service_role;

-- Verify the final structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'user_hymn_interactions'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Test insert (this will show us if it works)
DO $$
DECLARE
    test_user_id UUID;
    test_hymn_id INTEGER;
BEGIN
    -- Get a real user ID
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    -- Get a real hymn ID
    SELECT id INTO test_hymn_id FROM hymns LIMIT 1;
    
    IF test_user_id IS NOT NULL AND test_hymn_id IS NOT NULL THEN
        -- Try to insert a test record
        INSERT INTO public.user_hymn_interactions (user_id, hymn_id, action_type)
        VALUES (test_user_id, test_hymn_id, 'view');
        
        RAISE NOTICE '✅ Test insert successful! User: %, Hymn: %', test_user_id, test_hymn_id;
        
        -- Clean up test record
        DELETE FROM public.user_hymn_interactions WHERE action_type = 'view' AND created_at > NOW() - INTERVAL '1 minute';
    ELSE
        RAISE NOTICE '⚠️ Could not find test user or hymn';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ Test insert failed: %', SQLERRM;
END $$;

RAISE NOTICE '🎯 User hymn interactions table setup complete!';

