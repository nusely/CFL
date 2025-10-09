-- Fix notification_campaigns table structure
-- Add missing columns and ensure proper structure

-- First, check current table structure
SELECT 'Current Table Structure' as info, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'notification_campaigns' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Add missing columns if they don't exist
DO $$ 
BEGIN
    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'is_active'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN is_active BOOLEAN DEFAULT true;
        RAISE NOTICE '✅ Added is_active column to notification_campaigns';
    ELSE
        RAISE NOTICE 'ℹ️ is_active column already exists';
    END IF;

    -- Add priority column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'priority'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN priority TEXT DEFAULT 'normal';
        RAISE NOTICE '✅ Added priority column to notification_campaigns';
    ELSE
        RAISE NOTICE 'ℹ️ priority column already exists';
    END IF;

    -- Add scheduled_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'scheduled_at'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN scheduled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added scheduled_at column to notification_campaigns';
    ELSE
        RAISE NOTICE 'ℹ️ scheduled_at column already exists';
    END IF;

    -- Add type column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'notification_campaigns' 
        AND column_name = 'type'
    ) THEN
        ALTER TABLE notification_campaigns ADD COLUMN type TEXT DEFAULT 'announcement';
        RAISE NOTICE '✅ Added type column to notification_campaigns';
    ELSE
        RAISE NOTICE 'ℹ️ type column already exists';
    END IF;
END $$;

-- Update existing records to have default values
UPDATE notification_campaigns 
SET 
    is_active = COALESCE(is_active, true),
    priority = COALESCE(priority, 'normal'),
    scheduled_at = COALESCE(scheduled_at, NOW()),
    type = COALESCE(type, 'announcement')
WHERE is_active IS NULL 
   OR priority IS NULL 
   OR scheduled_at IS NULL 
   OR type IS NULL;

-- Verify the updated table structure
SELECT 'Updated Table Structure' as info, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'notification_campaigns' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show current data
SELECT 'Current Data' as info, * FROM notification_campaigns;

-- Success message
SELECT '🎯 notification_campaigns table fixed! All required columns added.' as status;

