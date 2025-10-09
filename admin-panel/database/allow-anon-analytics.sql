-- ================================================
-- Allow Anonymous Access to Analytics Data
-- ================================================
-- This allows the admin panel (using anon key) to read analytics data

-- Drop existing policies
DROP POLICY IF EXISTS "Allow authenticated users to insert their own interactions" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to view their own interactions" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow service role full access" ON public.user_hymn_interactions;
DROP POLICY IF EXISTS "Allow authenticated users to read all interactions" ON public.user_hymn_interactions;

-- Create new policies that allow anon access for analytics
CREATE POLICY "Allow anon to read interactions for analytics"
  ON public.user_hymn_interactions
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow authenticated users to insert their own interactions"
  ON public.user_hymn_interactions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to view their own interactions"
  ON public.user_hymn_interactions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Grant permissions to anon role
GRANT SELECT ON public.user_hymn_interactions TO anon;

-- Test if anon can now read the data
SELECT 
  'Anon Access Test' as test,
  COUNT(*) as total_interactions
FROM user_hymn_interactions;

RAISE NOTICE '✅ Anonymous access enabled for analytics!';

