# CFL Hymnal - Future Cloud Architecture

## 🏗️ Recommended Architecture (Clean & Future-Proof)

| Layer | Tech Choice | Purpose |
|-------|-------------|---------|
| **Hymn Lyrics & Metadata** | Static JSON (bundled + remote updates) | All LIS/TAB hymns |
| **User Accounts** | Cloud PostgreSQL | Auth, subscriptions, sync |
| **Favorites / Usage Analytics** | Cloud PostgreSQL (synced) + AsyncStorage (cache) | Store & sync |
| **Settings (offline)** | AsyncStorage/MMKV | Theme, last hymn viewed |
| **Audio Files** | Cloud/CDN (e.g. AWS S3) | Stream/download |

## 🔄 Update Flow

1. **App loads** bundled `hymns.json` for instant offline use
2. **On launch**, app checks a version endpoint (`/hymns/version`) on your backend
3. **If a newer version exists:**
   - Downloads updated JSON
   - Caches it locally (overwrites old version)
4. **User favorites & settings** remain in cloud PostgreSQL, so they sync across devices

## 📊 Cloud PostgreSQL Schema (Future)

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- User favorites (synced across devices)
CREATE TABLE user_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  hymn_id INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, hymn_id)
);

-- User settings (synced across devices)
CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, setting_key)
);

-- Usage analytics
CREATE TABLE hymn_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  hymn_id INTEGER NOT NULL,
  action VARCHAR(50) NOT NULL, -- 'view', 'favorite', 'search', 'play'
  timestamp TIMESTAMP DEFAULT NOW(),
  metadata JSONB -- Additional context
);

-- Content versions
CREATE TABLE content_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version VARCHAR(20) NOT NULL,
  content_type VARCHAR(50) NOT NULL, -- 'hymns', 'themes', 'audio'
  file_url TEXT NOT NULL,
  file_size BIGINT,
  checksum VARCHAR(64),
  created_at TIMESTAMP DEFAULT NOW(),
  is_active BOOLEAN DEFAULT false
);
```

## 🚀 Implementation Phases

### **Phase 1: Current (JSON + AsyncStorage)**
- ✅ Static JSON files for hymns
- ✅ AsyncStorage for user data
- ✅ No database complexity
- ✅ Fast and reliable

### **Phase 2: Content Updates (Future)**
- 📡 Version checking API
- 📥 Remote JSON downloads
- 🔄 Background content updates
- 📊 Update analytics

### **Phase 3: User Accounts (Future)**
- 👤 User authentication
- ☁️ Cloud PostgreSQL database
- 🔄 Cross-device sync
- 📊 Usage analytics

### **Phase 4: Advanced Features (Future)**
- 🎵 Audio streaming from CDN
- 🤖 AI hymn recognition
- 📱 Push notifications
- 🌐 Multi-language support

## 💡 Benefits of This Architecture

1. **🚀 Performance**: JSON files are fast to load and parse
2. **🛡️ Reliability**: No database failures or migrations
3. **📱 Offline**: Works completely offline
4. **🔄 Updates**: Easy content updates via JSON
5. **☁️ Scalable**: Ready for cloud features when needed
6. **💰 Cost-effective**: No database hosting costs initially

## 🔧 Current Implementation

The app currently uses:
- **JSON files** for hymn data (fast, reliable)
- **AsyncStorage** for user preferences (favorites, settings)
- **No database** (simplified, bulletproof)

This gives you a solid foundation that can be enhanced with cloud features later! 🎯
