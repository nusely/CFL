-- Fix Push Notification Token Column
-- This script ensures the user_notification_tokens table has all required columns

-- ========================================
-- 1. CHECK CURRENT STRUCTURE
-- ========================================

SELECT 'Current user_notification_tokens Structure' as info, 
       column_name, 
       data_type, 
       is_nullable,
       column_default
FROM information_schema.columns 
WHERE table_name = 'user_notification_tokens' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- ========================================
-- 2. ADD MISSING COLUMNS
-- ========================================

DO $$ 
BEGIN
    -- Add token column (the main issue)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_notification_tokens' 
        AND column_name = 'token'
    ) THEN
        ALTER TABLE user_notification_tokens ADD COLUMN token TEXT NOT NULL;
        RAISE NOTICE '✅ Added token column to user_notification_tokens';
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

    -- Add last_used column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_notification_tokens' 
        AND column_name = 'last_used'
    ) THEN
        ALTER TABLE user_notification_tokens ADD COLUMN last_used TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added last_used column to user_notification_tokens';
    END IF;

    -- Add created_at column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_notification_tokens' 
        AND column_name = 'created_at'
    ) THEN
        ALTER TABLE user_notification_tokens ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added created_at column to user_notification_tokens';
    END IF;

    -- Add updated_at column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_notification_tokens' 
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE user_notification_tokens ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added updated_at column to user_notification_tokens';
    END IF;
END $$;

-- ========================================
-- 3. CREATE UNIQUE CONSTRAINT
-- ========================================

-- Create unique constraint on user_id + token (if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'user_notification_tokens_user_id_token_key'
    ) THEN
        ALTER TABLE user_notification_tokens 
        ADD CONSTRAINT user_notification_tokens_user_id_token_key 
        UNIQUE (user_id, token);
        RAISE NOTICE '✅ Added unique constraint on user_id + token';
    END IF;
END $$;

-- ========================================
-- 4. VERIFY FIX
-- ========================================

SELECT 'Fixed user_notification_tokens Structure' as info, 
       column_name, 
       data_type, 
       is_nullable,
       column_default
FROM information_schema.columns 
WHERE table_name = 'user_notification_tokens' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check constraints
SELECT 'Constraints' as info, conname as constraint_name
FROM pg_constraint
WHERE conrelid = 'user_notification_tokens'::regclass;

-- Success message
DO $$ 
BEGIN
    RAISE NOTICE '🎯 Push notification token column fixed! You can now save push tokens.';
END $$;


