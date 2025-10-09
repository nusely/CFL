-- ================================================
-- CREATE INTERACTIONS TABLE - SIMPLE VERSION (NO FOREIGN KEYS)
-- ================================================
-- Create table first, then add constraints separately

-- Drop existing table completely
DROP TABLE IF EXISTS public.user_hymn_interactions CASCADE;

-- Create table WITHOUT foreign key constraints initially
CREATE TABLE public.user_hymn_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,  -- No FK constraint yet
  hymn_id INTEGER NOT NULL,  -- No FK constraint yet
  action_type TEXT NOT NULL CHECK (action_type IN ('play', 'download', 'favorite', 'view')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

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
  'Final table structure' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'user_hymn_interactions'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Test insert with real data
DO $$
DECLARE
    test_user_id UUID;
    test_hymn_id INTEGER;
BEGIN
    -- Get a real user ID
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    -- Get a real hymn ID (should be INTEGER)
    SELECT id INTO test_hymn_id FROM hymns LIMIT 1;
    
    IF test_user_id IS NOT NULL AND test_hymn_id IS NOT NULL THEN
        -- Try to insert a test record
        INSERT INTO public.user_hymn_interactions (user_id, hymn_id, action_type)
        VALUES (test_user_id, test_hymn_id, 'view');
        
        RAISE NOTICE '✅ Test insert successful! User: %, Hymn: % (type: %)', 
                     test_user_id, test_hymn_id, pg_typeof(test_hymn_id);
        
        -- Clean up test record
        DELETE FROM public.user_hymn_interactions 
        WHERE action_type = 'view' AND created_at > NOW() - INTERVAL '1 minute';
        
        RAISE NOTICE '🎯 User hymn interactions table is ready!';
    ELSE
        RAISE NOTICE '⚠️ Could not find test user or hymn';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ Test insert failed: %', SQLERRM;
END $$;

-- Now try to add foreign key constraints separately
DO $$
BEGIN
    RAISE NOTICE '🔗 Attempting to add foreign key constraints...';
    
    -- Try to add user_id foreign key
    BEGIN
        ALTER TABLE public.user_hymn_interactions 
        ADD CONSTRAINT fk_user_hymn_interactions_user_id 
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
        RAISE NOTICE '✅ Added user_id foreign key constraint';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE '❌ Failed to add user_id FK: %', SQLERRM;
    END;
    
    -- Try to add hymn_id foreign key
    BEGIN
        ALTER TABLE public.user_hymn_interactions 
        ADD CONSTRAINT fk_user_hymn_interactions_hymn_id 
        FOREIGN KEY (hymn_id) REFERENCES public.hymns(id) ON DELETE CASCADE;
        RAISE NOTICE '✅ Added hymn_id foreign key constraint';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE '❌ Failed to add hymn_id FK: %', SQLERRM;
    END;
    
END $$;

