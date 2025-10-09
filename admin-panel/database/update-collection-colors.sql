-- Update Collection Colors
-- This script updates collection colors to match across app and admin panel

-- Update collection colors
UPDATE collections
SET color = CASE name
  WHEN 'LIS' THEN '#10B981'           -- Green (Tailwind emerald-500)
  WHEN 'TAB' THEN '#3B82F6'           -- Blue (Tailwind blue-500)
  WHEN 'HYMN_B' THEN '#8B5CF6'        -- Purple (Tailwind violet-500)
  WHEN 'OTHERS' THEN 'rgb(231, 199, 19)'  -- Custom yellow-orange
  ELSE color
END
WHERE name IN ('LIS', 'TAB', 'HYMN_B', 'OTHERS');

-- Verify the update
SELECT name, display_name, color, description
FROM collections
WHERE name IN ('LIS', 'TAB', 'HYMN_B', 'OTHERS')
ORDER BY order_index;

-- Success message
DO $$ 
BEGIN
    RAISE NOTICE '✅ Collection colors updated successfully!';
END $$;


