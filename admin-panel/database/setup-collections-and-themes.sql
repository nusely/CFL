-- ============================================
-- COMPLETE SETUP FOR COLLECTIONS AND THEMES
-- Run this entire script in Supabase SQL Editor
-- ============================================

-- ============================================
-- PART 1: COLLECTIONS TABLE
-- ============================================

-- Drop existing collections table if it exists
DROP TABLE IF EXISTS collections CASCADE;

-- Create collections table
CREATE TABLE collections (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50) DEFAULT 'music',
  color VARCHAR(20) DEFAULT '#FF6347',
  order_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert default collections
INSERT INTO collections (name, display_name, description, icon, color, order_index) VALUES
  ('LIS', 'LIS', 'Laudamus in Songs - Main English Hymnal', 'music', '#FF6347', 1),
  ('TAB', 'TAB', 'Taba dzi Ashaƒoƒo - Ewe Hymnal', 'book', '#4169E1', 2),
  ('HYMN B', 'Hymn B', 'Additional Hymn Collection B', 'musical-note', '#FFD700', 3),
  ('OTHERS', 'Others', 'Miscellaneous Hymns and Songs', 'library', '#32CD32', 4);

-- Create trigger function for collections
CREATE OR REPLACE FUNCTION update_collections_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for collections
CREATE TRIGGER collections_updated_at_trigger
BEFORE UPDATE ON collections
FOR EACH ROW
EXECUTE FUNCTION update_collections_updated_at();

-- ============================================
-- PART 2: THEMES TABLE
-- ============================================

-- Drop existing themes table if it exists
DROP TABLE IF EXISTS themes CASCADE;

-- Create themes table
CREATE TABLE themes (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50) DEFAULT 'tag',
  color VARCHAR(20) DEFAULT '#FF6347',
  parent_theme_id INTEGER REFERENCES themes(id) ON DELETE SET NULL,
  order_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  hymn_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert default themes
INSERT INTO themes (name, display_name, description, icon, color, order_index) VALUES
  ('worship', 'Worship & Praise', 'Hymns of worship, praise, and adoration', 'star', '#FF6347', 1),
  ('prayer', 'Prayer & Devotion', 'Hymns focused on prayer and personal devotion', 'praying-hands', '#4169E1', 2),
  ('atonement', 'Atonement', 'Hymns about Christ''s sacrifice and atonement', 'cross', '#8B0000', 3),
  ('forgiveness', 'Forgiveness', 'Hymns about God''s forgiveness and mercy', 'heart', '#FF69B4', 4),
  ('salvation', 'Salvation', 'Hymns about redemption and eternal life', 'shield', '#32CD32', 5),
  ('grace', 'Grace & Mercy', 'Hymns celebrating God''s grace', 'dove', '#9370DB', 6),
  ('faith', 'Faith & Trust', 'Hymns about faith, trust, and confidence in God', 'anchor', '#4682B4', 7),
  ('love', 'Love of God', 'Hymns about God''s love and our love for Him', 'heart-fill', '#DC143C', 8),
  ('holy_spirit', 'Holy Spirit', 'Hymns about the Holy Spirit', 'wind', '#FFD700', 9),
  ('church', 'Church & Fellowship', 'Hymns about the church and Christian fellowship', 'users', '#20B2AA', 10),
  ('mission', 'Mission & Evangelism', 'Hymns about spreading the Gospel', 'globe', '#FF8C00', 11),
  ('comfort', 'Comfort & Peace', 'Hymns offering comfort and peace', 'sun', '#87CEEB', 12),
  ('guidance', 'Guidance & Direction', 'Hymns seeking God''s guidance', 'compass', '#DAA520', 13),
  ('joy', 'Joy & Celebration', 'Hymns expressing joy and celebration', 'sparkles', '#FFD700', 14),
  ('thanksgiving', 'Thanksgiving', 'Hymns of gratitude and thanksgiving', 'gift', '#FF6347', 15),
  ('christmas', 'Christmas', 'Christmas hymns and carols', 'christmas-tree', '#DC143C', 16),
  ('easter', 'Easter', 'Easter hymns celebrating resurrection', 'sunrise', '#FFD700', 17),
  ('baptism', 'Baptism', 'Hymns for baptism services', 'droplet', '#4169E1', 18),
  ('communion', 'Communion', 'Hymns for the Lord''s Supper', 'bread', '#8B4513', 19),
  ('morning', 'Morning', 'Morning hymns and songs', 'sunrise', '#FFD700', 20),
  ('evening', 'Evening', 'Evening hymns and songs', 'moon', '#191970', 21),
  ('children', 'Children', 'Hymns for children', 'child', '#FF69B4', 22),
  ('youth', 'Youth', 'Hymns for youth', 'users-2', '#9370DB', 23),
  ('marriage', 'Marriage', 'Hymns for weddings', 'rings', '#FFD700', 24),
  ('funeral', 'Funeral', 'Hymns for funerals and remembrance', 'candle', '#696969', 25);

-- Create trigger function for themes
CREATE OR REPLACE FUNCTION update_themes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for themes
CREATE TRIGGER themes_updated_at_trigger
BEFORE UPDATE ON themes
FOR EACH ROW
EXECUTE FUNCTION update_themes_updated_at();

-- ============================================
-- VERIFICATION
-- ============================================

-- Show all collections
SELECT 
  '=== COLLECTIONS ===' AS section,
  id,
  name,
  display_name,
  description,
  icon,
  color,
  order_index,
  is_active
FROM collections 
ORDER BY order_index;

-- Show all themes
SELECT 
  '=== THEMES ===' AS section,
  id,
  name,
  display_name,
  description,
  color,
  order_index,
  is_active
FROM themes 
ORDER BY order_index
LIMIT 10;

-- Show counts
SELECT 
  '=== SUMMARY ===' AS section,
  (SELECT COUNT(*) FROM collections) AS total_collections,
  (SELECT COUNT(*) FROM themes) AS total_themes;



