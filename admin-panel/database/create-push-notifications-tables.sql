-- Create tables for push notifications system
-- This allows admins to send notifications to app users

-- User notification tokens (for Expo push notifications)
CREATE TABLE IF NOT EXISTS user_notification_tokens (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expo_token TEXT NOT NULL,
  device_type VARCHAR(20) DEFAULT 'mobile', -- 'ios', 'android', 'web'
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, expo_token) -- One user can have multiple devices
);

-- Notification campaigns
CREATE TABLE IF NOT EXISTS notification_campaigns (
  id SERIAL PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  notification_type VARCHAR(50) DEFAULT 'general', -- 'general', 'hymn_of_day', 'featured_hymn', 'announcement'
  target_audience VARCHAR(50) DEFAULT 'all', -- 'all', 'logged_in', 'specific_users'
  target_user_ids UUID[], -- Array of specific user IDs if target_audience is 'specific_users'
  scheduled_at TIMESTAMP WITH TIME ZONE, -- NULL for immediate sending
  status VARCHAR(20) DEFAULT 'draft', -- 'draft', 'scheduled', 'sent', 'failed'
  created_by INTEGER REFERENCES admin_users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notification delivery logs
CREATE TABLE IF NOT EXISTS notification_delivery_logs (
  id SERIAL PRIMARY KEY,
  campaign_id INTEGER REFERENCES notification_campaigns(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  expo_token TEXT NOT NULL,
  status VARCHAR(20) NOT NULL, -- 'sent', 'delivered', 'failed', 'error'
  error_message TEXT,
  expo_ticket_id TEXT, -- Expo's ticket ID for tracking
  delivered_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notification templates
CREATE TABLE IF NOT EXISTS notification_templates (
  id SERIAL PRIMARY KEY,
  template_name VARCHAR(100) NOT NULL UNIQUE,
  title_template TEXT NOT NULL,
  message_template TEXT NOT NULL,
  notification_type VARCHAR(50) NOT NULL,
  variables JSONB DEFAULT '{}', -- Template variables like {hymn_title}, {user_name}
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_notification_tokens_user_id ON user_notification_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notification_tokens_active ON user_notification_tokens(is_active);
CREATE INDEX IF NOT EXISTS idx_notification_campaigns_status ON notification_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_notification_campaigns_scheduled ON notification_campaigns(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_logs_campaign ON notification_delivery_logs(campaign_id);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_logs_user ON notification_delivery_logs(user_id);

-- Create function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_user_notification_tokens_updated_at 
  BEFORE UPDATE ON user_notification_tokens 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_campaigns_updated_at 
  BEFORE UPDATE ON notification_campaigns 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_templates_updated_at 
  BEFORE UPDATE ON notification_templates 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default notification templates
INSERT INTO notification_templates (template_name, title_template, message_template, notification_type, variables)
VALUES 
  ('hymn_of_day', '🎵 Hymn of the Day', 'Today''s featured hymn: {hymn_title} (#{hymn_number})', 'hymn_of_day', '{"hymn_title": "string", "hymn_number": "string"}'),
  ('featured_hymn', '⭐ Featured Hymn', 'Check out this featured hymn: {hymn_title}', 'featured_hymn', '{"hymn_title": "string"}'),
  ('general_announcement', '📢 Announcement', '{message}', 'general', '{"message": "string"}'),
  ('welcome_user', 'Welcome to CFL Hymnal!', 'Hi {user_name}, welcome to CFL Hymnal. Start exploring our collection of hymns!', 'general', '{"user_name": "string"}')
ON CONFLICT (template_name) DO NOTHING;

-- Show the created tables
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name IN ('user_notification_tokens', 'notification_campaigns', 'notification_delivery_logs', 'notification_templates')
ORDER BY table_name, ordinal_position;
