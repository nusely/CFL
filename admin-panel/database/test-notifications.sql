-- Test Notifications and Announcements
-- This script creates test data for push notifications and announcements

-- Insert test announcement
INSERT INTO notification_campaigns (
  title,
  message,
  type,
  priority,
  is_active,
  scheduled_at,
  created_at
) VALUES (
  'Welcome to CFL Hymnal! 🎵',
  'We''re excited to have you here! Explore our collection of inspiring hymns and discover new favorites.',
  'announcement',
  'high',
  true,
  NOW(),
  NOW()
);

-- Insert another test announcement
INSERT INTO notification_campaigns (
  title,
  message,
  type,
  priority,
  is_active,
  scheduled_at,
  created_at
) VALUES (
  'New Featured Hymn Added! ⭐',
  'Check out our latest featured hymn: "Amazing Grace" - now available in the featured carousel.',
  'announcement',
  'medium',
  true,
  NOW(),
  NOW()
);

-- Insert a test push notification template
INSERT INTO notification_templates (
  template_name,
  title_template,
  body_template,
  is_active,
  created_at
) VALUES (
  'hymn_featured',
  'New Featured Hymn: {{hymn_title}}',
  'Check out the latest featured hymn: {{hymn_title}} ({{hymn_collection}} #{{hymn_number}})',
  true,
  NOW()
);

-- Insert a test notification campaign for push notifications
INSERT INTO notification_campaigns (
  title,
  message,
  type,
  priority,
  is_active,
  scheduled_at,
  target_audience,
  created_at
) VALUES (
  'New Hymn Added',
  'A new hymn has been added to our collection! Check it out now.',
  'push_notification',
  'medium',
  true,
  NOW(),
  'all_users',
  NOW()
);

-- Verify the test data
SELECT 'Test Announcements' as test_type, COUNT(*) as count 
FROM notification_campaigns 
WHERE type = 'announcement' AND is_active = true;

SELECT 'Test Push Notifications' as test_type, COUNT(*) as count 
FROM notification_campaigns 
WHERE type = 'push_notification' AND is_active = true;

SELECT 'Test Templates' as test_type, COUNT(*) as count 
FROM notification_templates 
WHERE is_active = true;

-- Success message
SELECT '🎉 Test notifications and announcements created! Check the mobile app for announcements banner.' as status;

