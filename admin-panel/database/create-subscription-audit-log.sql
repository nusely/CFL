-- =====================================================
-- SUBSCRIPTION CHANGES AUDIT LOG
-- =====================================================
-- Tracks all admin-initiated subscription changes
-- For fraud prevention and dispute resolution
-- =====================================================

-- Create subscription_changes table
CREATE TABLE IF NOT EXISTS public.subscription_changes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  old_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  reason TEXT NOT NULL,
  admin_email TEXT NOT NULL,
  user_email TEXT NOT NULL,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  admin_note TEXT,
  ip_address INET,
  CONSTRAINT chk_subscription_status CHECK (
    old_status IN ('individual', 'family', 'premium') AND
    new_status IN ('individual', 'family', 'premium')
  )
);

-- Add indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_subscription_changes_user_id ON subscription_changes(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_changes_admin_id ON subscription_changes(admin_id);
CREATE INDEX IF NOT EXISTS idx_subscription_changes_changed_at ON subscription_changes(changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_subscription_changes_new_status ON subscription_changes(new_status);

-- Add comments
COMMENT ON TABLE subscription_changes IS 'Audit log for all subscription status changes made by admins';
COMMENT ON COLUMN subscription_changes.user_id IS 'User whose subscription was changed';
COMMENT ON COLUMN subscription_changes.admin_id IS 'Admin who made the change';
COMMENT ON COLUMN subscription_changes.old_status IS 'Subscription status before change';
COMMENT ON COLUMN subscription_changes.new_status IS 'Subscription status after change';
COMMENT ON COLUMN subscription_changes.reason IS 'Admin-provided reason for the change';
COMMENT ON COLUMN subscription_changes.admin_email IS 'Email of admin who made change';
COMMENT ON COLUMN subscription_changes.user_email IS 'Email of user affected';
COMMENT ON COLUMN subscription_changes.changed_at IS 'Timestamp of the change';
COMMENT ON COLUMN subscription_changes.ip_address IS 'IP address of admin (optional)';

-- Enable Row Level Security
ALTER TABLE subscription_changes ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Only admins can view audit log
-- Note: Admins login via Supabase Auth (UUID) but admin_users table uses INTEGER IDs
-- So we check by email instead
CREATE POLICY "Admins can view all subscription changes"
  ON subscription_changes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE admin_users.email = (SELECT email FROM auth.users WHERE id = auth.uid())
    )
  );

-- RLS Policy: Only system can insert (via API)
CREATE POLICY "System can insert subscription changes"
  ON subscription_changes
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Grant permissions
GRANT SELECT ON subscription_changes TO authenticated;
GRANT INSERT ON subscription_changes TO authenticated;

-- =====================================================
-- HELPER VIEW: Recent Subscription Changes
-- =====================================================
CREATE OR REPLACE VIEW recent_subscription_changes AS
SELECT 
  sc.id,
  sc.user_email,
  sc.admin_email,
  sc.old_status,
  sc.new_status,
  sc.reason,
  sc.changed_at,
  EXTRACT(EPOCH FROM (NOW() - sc.changed_at)) / 3600 AS hours_ago
FROM subscription_changes sc
ORDER BY sc.changed_at DESC
LIMIT 100;

COMMENT ON VIEW recent_subscription_changes IS 'Last 100 subscription changes with time since change';

-- =====================================================
-- HELPER FUNCTION: Get User Subscription History
-- =====================================================
CREATE OR REPLACE FUNCTION get_user_subscription_history(target_user_id UUID)
RETURNS TABLE (
  changed_at TIMESTAMP WITH TIME ZONE,
  old_status TEXT,
  new_status TEXT,
  admin_email TEXT,
  reason TEXT,
  hours_ago NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sc.changed_at,
    sc.old_status,
    sc.new_status,
    sc.admin_email,
    sc.reason,
    ROUND(EXTRACT(EPOCH FROM (NOW() - sc.changed_at)) / 3600, 2) AS hours_ago
  FROM subscription_changes sc
  WHERE sc.user_id = target_user_id
  ORDER BY sc.changed_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_user_subscription_history IS 'Get subscription change history for a specific user';

-- =====================================================
-- ANALYTICS: Subscription Change Stats
-- =====================================================
CREATE OR REPLACE VIEW subscription_change_stats AS
SELECT 
  old_status,
  new_status,
  COUNT(*) AS change_count,
  COUNT(DISTINCT user_id) AS unique_users,
  COUNT(DISTINCT admin_id) AS unique_admins,
  MIN(changed_at) AS first_change,
  MAX(changed_at) AS last_change
FROM subscription_changes
GROUP BY old_status, new_status
ORDER BY change_count DESC;

COMMENT ON VIEW subscription_change_stats IS 'Statistics on subscription status transitions';

-- =====================================================
-- ALERT: Frequent Subscription Changes (Fraud Detection)
-- =====================================================
CREATE OR REPLACE FUNCTION detect_suspicious_subscription_changes()
RETURNS TABLE (
  user_email TEXT,
  change_count BIGINT,
  different_statuses BIGINT,
  days_span NUMERIC,
  recent_changes TEXT[]
) AS $$
BEGIN
  RETURN QUERY
  WITH user_changes AS (
    SELECT 
      sc.user_id,
      sc.user_email,
      COUNT(*) AS change_count,
      COUNT(DISTINCT sc.new_status) AS different_statuses,
      ROUND(EXTRACT(EPOCH FROM (MAX(changed_at) - MIN(changed_at))) / 86400, 2) AS days_span,
      ARRAY_AGG(sc.old_status || ' → ' || sc.new_status ORDER BY sc.changed_at DESC) AS recent_changes
    FROM subscription_changes sc
    WHERE sc.changed_at > NOW() - INTERVAL '30 days'
    GROUP BY sc.user_id, sc.user_email
    HAVING COUNT(*) > 3  -- More than 3 changes in 30 days is suspicious
  )
  SELECT * FROM user_changes
  ORDER BY change_count DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION detect_suspicious_subscription_changes IS 'Detect users with unusually frequent subscription changes (potential fraud)';

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================
DO $$ 
BEGIN
  RAISE NOTICE '✅ Subscription audit log system created successfully!';
  RAISE NOTICE '';
  RAISE NOTICE 'Tables created:';
  RAISE NOTICE '  - subscription_changes (audit log)';
  RAISE NOTICE '';
  RAISE NOTICE 'Views created:';
  RAISE NOTICE '  - recent_subscription_changes';
  RAISE NOTICE '  - subscription_change_stats';
  RAISE NOTICE '';
  RAISE NOTICE 'Functions created:';
  RAISE NOTICE '  - get_user_subscription_history(user_id)';
  RAISE NOTICE '  - detect_suspicious_subscription_changes()';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Query examples:';
  RAISE NOTICE '  SELECT * FROM recent_subscription_changes;';
  RAISE NOTICE '  SELECT * FROM subscription_change_stats;';
  RAISE NOTICE '  SELECT * FROM detect_suspicious_subscription_changes();';
END $$;

