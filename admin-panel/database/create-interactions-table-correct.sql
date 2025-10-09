-- ================================================
-- Create User Hymn Interactions Table (CORRECT VERSION)
-- ================================================
-- Hymns table uses INTEGER IDs, not UUIDs
-- This script creates the correct table structure

-- Drop existing table if it exists
DROP TABLE IF EXISTS public.user_hymn_interactions CASCADE;

-- Create the table with INTEGER hymn_id
CREATE TABLE public.user_hymn_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hymn_id INTEGER NOT NULL REFERENCES public.hymns(id) ON DELETE CASCADE,  -- INTEGER, not UUID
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

-- Create helper functions for analytics
CREATE OR REPLACE FUNCTION get_hymn_play_count(hymn_id_param INTEGER)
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

-- Verify the setup
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'user_hymn_interactions'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Test that we can reference hymns table
SELECT 
  'hymns table check' as test,
  COUNT(*) as hymn_count,
  MIN(id) as min_id,
  MAX(id) as max_id
FROM hymns;

COMMENT ON TABLE public.user_hymn_interactions IS 'Tracks user interactions with hymns for analytics (INTEGER hymn_id)';
COMMENT ON COLUMN public.user_hymn_interactions.action_type IS 'Type of interaction: play, download, favorite, view';
COMMENT ON COLUMN public.user_hymn_interactions.metadata IS 'Additional metadata about the interaction (optional)';

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ User hymn interactions table created successfully with INTEGER hymn_id';
  RAISE NOTICE '📊 Ready to track: plays, views, favorites, downloads';
  RAISE NOTICE '🔒 RLS enabled with proper permissions for users and admins';
END $$;

