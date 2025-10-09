-- Check hymn_schedule table structure and data
SELECT 'Table Structure' as info, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'hymn_schedule' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check existing data
SELECT 'Current Data' as info, * FROM hymn_schedule 
WHERE scheduled_date = CURRENT_DATE
ORDER BY scheduled_date DESC;

-- Check all recent schedules
SELECT 'Recent Schedules' as info, * FROM hymn_schedule 
ORDER BY scheduled_date DESC 
LIMIT 10;

