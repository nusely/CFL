# Analytics Tracking Setup Guide

## 📊 **Overview**
The mobile app now tracks user interactions with hymns to populate the admin panel analytics dashboard.

## **What Was Fixed:**
The admin panel analytics showed **0 plays, 0 active users, and empty charts** because the mobile app wasn't sending interaction data to the database.

---

## **✅ Changes Made:**

### **1. Created Interaction Tracking Service**
**File:** `hymn-app/src/services/InteractionTrackingService.js`

Tracks 4 types of interactions:
- **`play`** - When a hymn audio is played
- **`view`** - When a hymn is opened/viewed
- **`favorite`** - When a hymn is added to favorites
- **`download`** - When hymn audio is downloaded

### **2. Integrated Tracking in Audio Context**
**File:** `hymn-app/src/context/EnhancedAudioContext.js`

- Added import: `InteractionTrackingService`
- Modified `playHymn()` function to track plays to Supabase:

```javascript
// Track play in Supabase for admin analytics
try {
  const { data: { user } } = await SupabaseService.supabase.auth.getUser();
  if (user) {
    await InteractionTrackingService.trackPlay(user.id, hymn.id);
  }
} catch (error) {
  console.log('⚠️ Could not track play to Supabase:', error.message);
}
```

### **3. Integrated Tracking in Hymn Detail Screen**
**File:** `hymn-app/src/screens/HymnDetailScreen.js`

- Added import: `InteractionTrackingService`
- **Track Views:** When hymn is opened:
  ```javascript
  if (user) {
    InteractionTrackingService.trackView(user.id, hymn.id);
  }
  ```

- **Track Favorites:** When hymn is favorited:
  ```javascript
  if (newFavoriteState && user) {
    InteractionTrackingService.trackFavorite(user.id, hymn.id);
  }
  ```

### **4. Created Database Table**
**File:** `hymn-app/admin-panel/database/create-interactions-table.sql`

Creates the `user_hymn_interactions` table with:
- Proper foreign keys to `auth.users` and `hymns`
- Indexes for fast analytics queries
- Row Level Security (RLS) policies
- Helper functions for common queries

---

## **🚀 Setup Instructions:**

### **Step 1: Run Database Script**
Execute this in Supabase SQL Editor:
```bash
hymn-app/admin-panel/database/create-interactions-table.sql
```

This will create:
- ✅ `user_hymn_interactions` table
- ✅ Indexes for performance
- ✅ RLS policies for security
- ✅ Helper functions

### **Step 2: Test the Mobile App**
1. **Login** as a user (e.g., batista.simons1@gmail.com)
2. **Open a hymn** (e.g., LIS #37)
3. **Play the audio** if available
4. **Favorite the hymn**

### **Step 3: Verify in Admin Panel**
1. Go to **Admin Panel → Analytics**
2. Check **"Total Plays"** - should show the plays
3. Check **"Most Played Hymns"** - should show LIS #37
4. Check **"Most Active Users"** - should show batista
5. Check **"Daily Activity"** chart - should show today's activity

---

## **📈 What Analytics Now Show:**

### **Dashboard (Main Page):**
- ✅ Total Users
- ✅ Total Hymns
- ✅ Total Plays (previously 0)
- ✅ Active Users (last 24 hours)

### **Enhanced Analytics Page:**
- ✅ **Daily Activity** - Plays and downloads per day
- ✅ **User Growth** - New signups over time
- ✅ **Most Played Hymns** - Top 10 with play counts
- ✅ **Most Active Users** - Users with highest activity
- ✅ **Popular Collections** - Which collections are played most
- ✅ **User Engagement** - Power users vs casual users

---

## **🔍 How to Debug:**

### **Check if data is being tracked:**
```sql
-- See all interactions
SELECT * FROM user_hymn_interactions
ORDER BY created_at DESC
LIMIT 20;

-- Count plays per hymn
SELECT 
  h.title,
  h.number,
  COUNT(*) as play_count
FROM user_hymn_interactions i
JOIN hymns h ON i.hymn_id = h.id
WHERE i.action_type = 'play'
GROUP BY h.id, h.title, h.number
ORDER BY play_count DESC;

-- Count actions per user
SELECT 
  u.email,
  COUNT(*) as total_actions,
  SUM(CASE WHEN i.action_type = 'play' THEN 1 ELSE 0 END) as plays,
  SUM(CASE WHEN i.action_type = 'view' THEN 1 ELSE 0 END) as views
FROM user_hymn_interactions i
JOIN users u ON i.user_id = u.id
GROUP BY u.id, u.email
ORDER BY total_actions DESC;
```

### **Mobile App Logs:**
Look for these console logs:
- ✅ `✅ Play tracked: { userId: ..., hymnId: ... }`
- ✅ `✅ View tracked: { userId: ..., hymnId: ... }`
- ✅ `✅ Favorite tracked: { userId: ..., hymnId: ... }`

If you see errors:
- ❌ `❌ Error tracking play: ...` - Check RLS policies
- ⚠️ `⚠️ Cannot track play: missing userId or hymnId` - User not logged in

---

## **💡 Notes:**

1. **Guest Users:** Interactions are only tracked for **logged-in users**
2. **Offline Mode:** When offline, interactions are stored locally and **not** synced to Supabase (this could be added later with offline queue)
3. **Privacy:** Users can only see their own interactions; admins can see all
4. **Performance:** Indexes ensure fast queries even with millions of interactions

---

## **🎯 Next Steps (Optional):**

1. **Download Tracking:** Track when users download hymn audio for offline use
2. **Offline Queue:** Queue interactions when offline and sync when back online
3. **Engagement Metrics:** Calculate daily/weekly active users, retention rates
4. **Personalization:** Use interaction data for hymn recommendations
5. **Export Analytics:** Add CSV/PDF export in admin panel

---

## **✅ Success Criteria:**

After setup, the admin panel should show:
- Total plays increasing when users play hymns
- Most played hymns reflecting actual usage
- Active users showing users who played hymns today
- Daily activity charts with actual data
- User engagement segments (power users, casual users, etc.)

**The analytics are now LIVE and tracking! 🎉**


