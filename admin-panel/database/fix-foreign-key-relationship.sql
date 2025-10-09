-- Fix Foreign Key Relationship Between user_hymn_interactions and users
-- This will allow proper joins in analytics queries

-- First, check if the foreign key exists
DO $$ 
BEGIN
    -- Check if foreign key exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_hymn_interactions_user_id_fkey'
        AND table_name = 'user_hymn_interactions'
    ) THEN
        -- Add the foreign key constraint
        ALTER TABLE user_hymn_interactions 
        ADD CONSTRAINT user_hymn_interactions_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
        
        RAISE NOTICE '✅ Foreign key constraint added successfully';
    ELSE
        RAISE NOTICE 'ℹ️ Foreign key constraint already exists';
    END IF;
END $$;

-- Verify the foreign key relationship
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'user_hymn_interactions'
    AND kcu.column_name = 'user_id';

-- Test the relationship with a simple query
SELECT 
    'Foreign Key Test' as test_name,
    COUNT(*) as total_interactions,
    COUNT(DISTINCT u.id) as unique_users_with_interactions
FROM user_hymn_interactions i
LEFT JOIN auth.users u ON i.user_id = u.id;

-- Success message
SELECT '🎯 Foreign key relationship fixed! Analytics queries should now work properly.' as status;

