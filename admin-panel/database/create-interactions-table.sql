-- ================================================
-- Create User Hymn Interactions Table for Analytics
-- ================================================
-- This table tracks all user interactions with hymns for analytics purposes
-- Supports: play, download, favorite, view actions

-- Create the table
CREATE TABLE IF NOT EXISTS public.user_hymn_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hymn_id INTEGER NOT NULL REFERENCES public.hymns(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('play', 'download', 'favorite', 'view')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_user_hymn_interactions_user_id 
  ON public.user_hymn_interactions(user_id);

CREATE INDEX IF NOT EXISTS idx_user_hymn_interactions_hymn_id 
  ON public.user_hymn_interactions(hymn_id);

CREATE INDEX IF NOT EXISTS idx_user_hymn_interactions_action_type 
  ON public.user_hymn_interactions(action_type);

CREATE INDEX IF NOT EXISTS idx_user_hymn_interactions_created_at 
  ON public.user_hymn_interactions(created_at DESC);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_user_hymn_interactions_composite 
  ON public.user_hymn_interactions(user_id, action_type, created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.user_hymn_interactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow users to insert their own interactions
CREATE POLICY "Users can insert their own interactions"
  ON public.user_hymn_interactions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Allow users to view their own interactions
CREATE POLICY "Users can view their own interactions"
  ON public.user_hymn_interactions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow admins to view all interactions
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

-- Allow service role to do anything (for analytics)
CREATE POLICY "Service role can do anything"
  ON public.user_hymn_interactions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Grant permissions
GRANT SELECT, INSERT ON public.user_hymn_interactions TO authenticated;
GRANT ALL ON public.user_hymn_interactions TO service_role;

-- Create a function to get total plays for a hymn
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

-- Create a function to get user's total actions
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

COMMENT ON TABLE public.user_hymn_interactions IS 'Tracks user interactions with hymns for analytics';
COMMENT ON COLUMN public.user_hymn_interactions.action_type IS 'Type of interaction: play, download, favorite, view';
COMMENT ON COLUMN public.user_hymn_interactions.metadata IS 'Additional metadata about the interaction (optional)';


