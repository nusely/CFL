-- ================================================
-- Fix User Hymn Interactions Table - Type Mismatch
-- ================================================
-- The error indicates hymn_id should be UUID, not INTEGER
-- Let's check the actual hymns table structure and fix accordingly

-- First, let's check the hymns table structure
DO $$
DECLARE
    hymn_id_type TEXT;
BEGIN
    SELECT data_type INTO hymn_id_type
    FROM information_schema.columns
    WHERE table_name = 'hymns' 
    AND column_name = 'id'
    AND table_schema = 'public';
    
    RAISE NOTICE 'Hymns table ID type: %', hymn_id_type;
    
    IF hymn_id_type = 'uuid' THEN
        RAISE NOTICE '✅ Hymns table uses UUID - need to update interactions table';
    ELSIF hymn_id_type = 'integer' THEN
        RAISE NOTICE '✅ Hymns table uses INTEGER - current setup is correct';
    ELSE
        RAISE NOTICE '⚠️ Unknown hymns ID type: %', hymn_id_type;
    END IF;
END $$;

-- ================================================
-- Option 1: If hymns.id is UUID, update interactions table
-- ================================================

-- Drop the existing table and recreate with UUID
DROP TABLE IF EXISTS public.user_hymn_interactions CASCADE;

-- Recreate with UUID hymn_id
CREATE TABLE public.user_hymn_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hymn_id UUID NOT NULL REFERENCES public.hymns(id) ON DELETE CASCADE,  -- Changed to UUID
  action_type TEXT NOT NULL CHECK (action_type IN ('play', 'download', 'favorite', 'view')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes for better query performance
CREATE INDEX idx_user_hymn_interactions_user_id 
  ON public.user_hymn_interactions(user_id);

CREATE INDEX idx_user_hymn_interactions_hymn_id 
  ON public.user_hymn_interactions(hymn_id);

CREATE INDEX idx_user_hymn_interactions_action_type 
  ON public.user_hymn_interactions(action_type);

CREATE INDEX idx_user_hymn_interactions_created_at 
  ON public.user_hymn_interactions(created_at DESC);

-- Composite index for common queries
CREATE INDEX idx_user_hymn_interactions_composite 
  ON public.user_hymn_interactions(user_id, action_type, created_at DESC);

-- Enable Row Level Security (RLS)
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

-- ================================================
-- Update the InteractionTrackingService to handle UUIDs
-- ================================================

-- Create helper functions for analytics
CREATE OR REPLACE FUNCTION get_hymn_play_count(hymn_id_param UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM public.user_hymn_interactions
    WHERE hymn_id = hymn_id_param
    AND action_type = 'play'
  );
END;
$$;

CREATE OR REPLACE FUNCTION get_user_total_actions(user_id_param UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM public.user_hymn_interactions
    WHERE user_id = user_id_param
  );
END;
$$;

-- ================================================
-- Verify the setup
-- ================================================

-- Test the table structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'user_hymn_interactions'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if we can query hymns
SELECT COUNT(*) as hymn_count FROM hymns LIMIT 1;

-- Check if we can query users
SELECT COUNT(*) as user_count FROM users LIMIT 1;

COMMENT ON TABLE public.user_hymn_interactions IS 'Tracks user interactions with hymns for analytics (UUID version)';
COMMENT ON COLUMN public.user_hymn_interactions.action_type IS 'Type of interaction: play, download, favorite, view';
COMMENT ON COLUMN public.user_hymn_interactions.metadata IS 'Additional metadata about the interaction (optional)';

RAISE NOTICE '✅ User hymn interactions table created successfully with UUID support';

