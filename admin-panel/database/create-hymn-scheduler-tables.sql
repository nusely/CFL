-- Create tables for Hymn of the Day scheduler
-- This allows admins to schedule featured hymns for specific dates

-- Hymn schedule table
CREATE TABLE IF NOT EXISTS hymn_schedule (
  id SERIAL PRIMARY KEY,
  hymn_id INTEGER NOT NULL REFERENCES hymns(id) ON DELETE CASCADE,
  scheduled_date DATE NOT NULL,
  is_featured BOOLEAN DEFAULT TRUE,
  notes TEXT,
  created_by INTEGER REFERENCES admin_users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(scheduled_date) -- Only one hymn per day
);

-- Schedule rotation rules table
CREATE TABLE IF NOT EXISTS schedule_rules (
  id SERIAL PRIMARY KEY,
  rule_name VARCHAR(100) NOT NULL,
  rule_type VARCHAR(50) NOT NULL, -- 'auto_rotation', 'collection_rotation', 'featured_only'
  collection_preference TEXT[], -- Which collections to prioritize
  theme_preference TEXT[], -- Which themes to prioritize
  rotation_interval INTEGER DEFAULT 30, -- Days between repeats
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Schedule history table (for tracking what was shown when)
CREATE TABLE IF NOT EXISTS schedule_history (
  id SERIAL PRIMARY KEY,
  hymn_id INTEGER NOT NULL REFERENCES hymns(id),
  scheduled_date DATE NOT NULL,
  displayed_date DATE NOT NULL,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_hymn_schedule_date ON hymn_schedule(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_hymn_schedule_hymn_id ON hymn_schedule(hymn_id);
CREATE INDEX IF NOT EXISTS idx_schedule_history_date ON schedule_history(displayed_date);
CREATE INDEX IF NOT EXISTS idx_schedule_history_hymn_id ON schedule_history(hymn_id);

-- Create function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_hymn_schedule_updated_at 
  BEFORE UPDATE ON hymn_schedule 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_schedule_rules_updated_at 
  BEFORE UPDATE ON schedule_rules 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default rotation rule
INSERT INTO schedule_rules (rule_name, rule_type, collection_preference, theme_preference, rotation_interval, is_active)
VALUES (
  'Default Auto Rotation',
  'auto_rotation',
  ARRAY['LIS', 'TAB', 'HYMN B', 'OTHERS'],
  ARRAY['worship', 'praise', 'salvation', 'faith'],
  30,
  TRUE
) ON CONFLICT DO NOTHING;

-- Show the created tables
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name IN ('hymn_schedule', 'schedule_rules', 'schedule_history')
ORDER BY table_name, ordinal_position;


