-- CFL Hymnal Database Schema
-- Run this in your Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  subscription_status VARCHAR(50) DEFAULT 'free' CHECK (subscription_status IN ('free', 'premium', 'family')),
  family_plan_owner_id UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  preferences JSONB DEFAULT '{}',
  metadata JSONB DEFAULT '{}'
);

-- Collections table
CREATE TABLE collections (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  language VARCHAR(50) DEFAULT 'English',
  parent_collection_id UUID REFERENCES collections(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Hymns table with optional Ewe/English relationships
CREATE TABLE hymns (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  number VARCHAR(50) NOT NULL,
  collection VARCHAR(50) NOT NULL,
  language VARCHAR(50) DEFAULT 'English',
  composer VARCHAR(255),
  year INTEGER,
  themes TEXT[] DEFAULT '{}',
  meter VARCHAR(50),
  key_signature VARCHAR(50),
  has_audio BOOLEAN DEFAULT FALSE,
  audio_url TEXT,
  audio_file_name VARCHAR(255),
  lyrics JSONB DEFAULT '{}',
  verses JSONB DEFAULT '[]',
  chorus JSONB,
  ewe_version_id UUID REFERENCES hymns(id),
  english_version_id UUID REFERENCES hymns(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(number, collection)
);

-- User favorites
CREATE TABLE user_favorites (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  hymn_id UUID REFERENCES hymns(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, hymn_id)
);

-- User playlists
CREATE TABLE playlists (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Playlist hymns
CREATE TABLE playlist_hymns (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  playlist_id UUID REFERENCES playlists(id) ON DELETE CASCADE,
  hymn_id UUID REFERENCES hymns(id) ON DELETE CASCADE,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(playlist_id, hymn_id)
);

-- User hymn interactions (for analytics)
CREATE TABLE user_hymn_interactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  hymn_id UUID REFERENCES hymns(id) ON DELETE CASCADE,
  action_type VARCHAR(50) NOT NULL CHECK (action_type IN ('view', 'favorite', 'unfavorite', 'play', 'search', 'download')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User settings
CREATE TABLE user_settings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  font_size VARCHAR(20) DEFAULT 'medium',
  theme VARCHAR(20) DEFAULT 'light',
  auto_play BOOLEAN DEFAULT FALSE,
  offline_mode BOOLEAN DEFAULT TRUE,
  sync_enabled BOOLEAN DEFAULT TRUE,
  language VARCHAR(10) DEFAULT 'en',
  notifications BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default collections
INSERT INTO collections (name, description, language) VALUES
('LIS', 'Lamb''s Inspiring Hymns', 'English'),
('TAB', 'Tabernacle Hymns', 'Ewe'),
('HYMN_B', 'Hymn B Collection', 'English'),
('OTHERS', 'Other Hymns', 'English');

-- Create indexes for better performance
CREATE INDEX idx_hymns_collection ON hymns(collection);
CREATE INDEX idx_hymns_title ON hymns(title);
CREATE INDEX idx_hymns_number ON hymns(number);
CREATE INDEX idx_hymns_themes ON hymns USING GIN(themes);
CREATE INDEX idx_user_favorites_user_id ON user_favorites(user_id);
CREATE INDEX idx_user_favorites_hymn_id ON user_favorites(hymn_id);
CREATE INDEX idx_playlist_hymns_playlist_id ON playlist_hymns(playlist_id);
CREATE INDEX idx_user_interactions_user_id ON user_hymn_interactions(user_id);
CREATE INDEX idx_user_interactions_hymn_id ON user_hymn_interactions(hymn_id);
CREATE INDEX idx_user_interactions_action_type ON user_hymn_interactions(action_type);
CREATE INDEX idx_user_interactions_created_at ON user_hymn_interactions(created_at);

-- Enable Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE hymns ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlist_hymns ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_hymn_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users can only see their own data
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON users FOR INSERT WITH CHECK (auth.uid() = id);

-- Hymns are public (readable by all authenticated users)
CREATE POLICY "Hymns are viewable by authenticated users" ON hymns FOR SELECT USING (auth.role() = 'authenticated');

-- User favorites are private
CREATE POLICY "Users can manage own favorites" ON user_favorites FOR ALL USING (auth.uid() = user_id);

-- Playlists are private (unless public)
CREATE POLICY "Users can manage own playlists" ON playlists FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Public playlists are viewable" ON playlists FOR SELECT USING (is_public = true);

-- Playlist hymns follow playlist permissions
CREATE POLICY "Playlist hymns follow playlist permissions" ON playlist_hymns FOR ALL USING (
  EXISTS (SELECT 1 FROM playlists WHERE id = playlist_id AND (user_id = auth.uid() OR is_public = true))
);

-- User interactions are private
CREATE POLICY "Users can manage own interactions" ON user_hymn_interactions FOR ALL USING (auth.uid() = user_id);

-- User settings are private
CREATE POLICY "Users can manage own settings" ON user_settings FOR ALL USING (auth.uid() = user_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_hymns_updated_at BEFORE UPDATE ON hymns FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_playlists_updated_at BEFORE UPDATE ON playlists FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
