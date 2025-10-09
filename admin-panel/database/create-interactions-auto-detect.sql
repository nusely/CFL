-- ================================================
-- AUTO-DETECT: Create Interactions Table with Correct Types
-- ================================================
-- This script automatically detects whether hymns uses INTEGER or UUID

-- First, let's check what the hymns table actually uses
DO $$
DECLARE
    hymn_id_type TEXT;
BEGIN
    SELECT data_type INTO hymn_id_type
    FROM information_schema.columns
    WHERE table_name = 'hymns' 
    AND column_name = 'id'
    AND table_schema = 'public';
    
    RAISE NOTICE '🔍 Detected hymns.id type: %', hymn_id_type;
    
    -- Drop existing table
    DROP TABLE IF EXISTS public.user_hymn_interactions CASCADE;
    
    IF hymn_id_type = 'integer' THEN
        RAISE NOTICE '✅ Creating table with INTEGER hymn_id';
        
        CREATE TABLE public.user_hymn_interactions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          hymn_id INTEGER NOT NULL REFERENCES public.hymns(id) ON DELETE CASCADE,
          action_type TEXT NOT NULL CHECK (action_type IN ('play', 'download', 'favorite', 'view')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          metadata JSONB DEFAULT '{}'::jsonb
        );
        
    ELSIF hymn_id_type = 'uuid' THEN
        RAISE NOTICE '✅ Creating table with UUID hymn_id';
        
        CREATE TABLE public.user_hymn_interactions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          hymn_id UUID NOT NULL REFERENCES public.hymns(id) ON DELETE CASCADE,
          action_type TEXT NOT NULL CHECK (action_type IN ('play', 'download', 'favorite', 'view')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          metadata JSONB DEFAULT '{}'::jsonb
        );
        
    ELSE
        RAISE EXCEPTION '❌ Unknown hymns.id type: %. Expected integer or uuid.', hymn_id_type;
    END IF;
    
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
  'Final table structure' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'user_hymn_interactions'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Test that we can reference both tables
SELECT 
  'Table compatibility check' as info,
  (SELECT COUNT(*) FROM hymns) as hymn_count,
  (SELECT COUNT(*) FROM auth.users) as user_count;

RAISE NOTICE '🎯 User hymn interactions table created successfully!';

