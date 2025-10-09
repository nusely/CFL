-- Fix All Notification Tables
-- This script fixes both notification_campaigns and user_notification_tokens tables

-- ========================================
-- 1. FIX notification_campaigns TABLE
-- ========================================

-- Check current structure
SELECT 'Current notification_campaigns Structure' as info, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'notification_campaigns' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Add missing columns to notification_campaigns
DO $$ 
BEGIN
    -- Add is_active column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'is_active'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN is_active BOOLEAN DEFAULT true;
        RAISE NOTICE '✅ Added is_active column to notification_campaigns';
    END IF;

    -- Add priority column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'priority'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN priority TEXT DEFAULT 'normal';
        RAISE NOTICE '✅ Added priority column to notification_campaigns';
    END IF;

    -- Add scheduled_at column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'scheduled_at'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN scheduled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added scheduled_at column to notification_campaigns';
    END IF;

    -- Add type column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'type'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN type TEXT DEFAULT 'announcement';
        RAISE NOTICE '✅ Added type column to notification_campaigns';
    END IF;

    -- Add target_audience column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'target_audience'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN target_audience TEXT DEFAULT 'all_users';
        RAISE NOTICE '✅ Added target_audience column to notification_campaigns';
    END IF;

    -- Add action_url column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'action_url'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN action_url TEXT;
        RAISE NOTICE '✅ Added action_url column to notification_campaigns';
    END IF;

    -- Add action_text column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'action_text'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN action_text TEXT;
        RAISE NOTICE '✅ Added action_text column to notification_campaigns';
    END IF;
END $$;

-- ========================================
-- 2. FIX user_notification_tokens TABLE
-- ========================================

-- Check current structure
SELECT 'Current user_notification_tokens Structure' as info, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_notification_tokens' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Add missing columns to user_notification_tokens
DO $$ 
BEGIN
    -- Add last_used column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_notification_tokens' 
        AND column_name = 'last_used'
    ) THEN
        ALTER TABLE user_notification_tokens ADD COLUMN last_used TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added last_used column to user_notification_tokens';
    END IF;

    -- Add device_type column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_notification_tokens' 
        AND column_name = 'device_type'
    ) THEN
        ALTER TABLE user_notification_tokens ADD COLUMN device_type TEXT DEFAULT 'unknown';
        RAISE NOTICE '✅ Added device_type column to user_notification_tokens';
    END IF;

    -- Add is_active column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_notification_tokens' 
        AND column_name = 'is_active'
    ) THEN
        ALTER TABLE user_notification_tokens ADD COLUMN is_active BOOLEAN DEFAULT true;
        RAISE NOTICE '✅ Added is_active column to user_notification_tokens';
    END IF;
END $$;

-- ========================================
-- 3. INSERT TEST DATA
-- ========================================

-- Insert test announcement
INSERT INTO notification_campaigns (
  title,
  message,
  type,
  priority,
  is_active,
  scheduled_at,
  target_audience,
  action_text
) VALUES (
  'Welcome to CFL Hymnal! 🎵',
  'We''re excited to have you here! Explore our collection of inspiring hymns and discover new favorites.',
  'announcement',
  'high',
  true,
  NOW(),
  'all_users',
  'Explore Hymns'
) ON CONFLICT DO NOTHING;

-- Insert another test announcement
INSERT INTO notification_campaigns (
  title,
  message,
  type,
  priority,
  is_active,
  scheduled_at,
  target_audience
) VALUES (
  'New Featured Hymn Added! ⭐',
  'Check out our latest featured hymn in the carousel on the home screen.',
  'announcement',
  'medium',
  true,
  NOW(),
  'all_users'
) ON CONFLICT DO NOTHING;

-- ========================================
-- 4. VERIFY FIXES
-- ========================================

-- Verify notification_campaigns structure
SELECT 'Fixed notification_campaigns Structure' as info, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'notification_campaigns' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Verify user_notification_tokens structure
SELECT 'Fixed user_notification_tokens Structure' as info, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_notification_tokens' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show test announcements
SELECT 'Test Announcements' as info, id, title, type, priority, is_active 
FROM notification_campaigns 
WHERE type = 'announcement';

-- Success message
SELECT '🎯 All notification tables fixed! Announcements should now work.' as status;

