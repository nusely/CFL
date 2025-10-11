# 📊 User Interaction Tracking - TODO

**Issue:** User Detail Modal shows zero stats because mobile app doesn't track interactions yet

---

## ❌ What's Missing

The mobile app currently does NOT record:
- ❌ Hymn views (when user opens a hymn)
- ❌ Audio plays (when user plays audio)
- ❌ Favorites (already tracked, but not in `user_interactions` table)
- ❌ Last activity timestamps

**Result:** Admin panel User Detail shows:
- Total Interactions: 0
- Audio Plays: 0
- Most Played: Empty
- Recent Activity: Empty

---

## ✅ What Needs to Be Implemented

### **1. Create UserInteractionService**

**Location:** `src/services/UserInteractionService.js`

```javascript
import { supabase } from '../config/supabase';

class UserInteractionService {
  /**
   * Log when user views a hymn
   */
  static async logView(userId, hymnId) {
    if (!userId) return; // Guest users not tracked
    
    try {
      await supabase.from('user_interactions').insert({
        user_id: userId,
        hymn_id: hymnId,
        interaction_type: 'view',
        interacted_at: new Date().toISOString(),
      });
    } catch (error) {
      console.log('Failed to log view:', error);
      // Don't block user experience if logging fails
    }
  }

  /**
   * Log when user plays audio
   */
  static async logAudioPlay(userId, hymnId, audioFileId = null) {
    if (!userId) return;
    
    try {
      await supabase.from('user_interactions').insert({
        user_id: userId,
        hymn_id: hymnId,
        interaction_type: 'audio_play',
        metadata: audioFileId ? { audio_file_id: audioFileId } : null,
        interacted_at: new Date().toISOString(),
      });
    } catch (error) {
      console.log('Failed to log audio play:', error);
    }
  }

  /**
   * Log when user favorites a hymn
   */
  static async logFavorite(userId, hymnId) {
    if (!userId) return;
    
    try {
      await supabase.from('user_interactions').insert({
        user_id: userId,
        hymn_id: hymnId,
        interaction_type: 'favorite',
        interacted_at: new Date().toISOString(),
      });
    } catch (error) {
      console.log('Failed to log favorite:', error);
    }
  }

  /**
   * Remove favorite log when user unfavorites
   */
  static async removeFavorite(userId, hymnId) {
    if (!userId) return;
    
    try {
      await supabase
        .from('user_interactions')
        .delete()
        .eq('user_id', userId)
        .eq('hymn_id', hymnId)
        .eq('interaction_type', 'favorite');
    } catch (error) {
      console.log('Failed to remove favorite log:', error);
    }
  }
}

export default UserInteractionService;
```

---

### **2. Update HymnDetailScreen**

**When user opens a hymn:**

```javascript
import UserInteractionService from '../services/UserInteractionService';

useEffect(() => {
  if (user && hymn) {
    // Log view
    UserInteractionService.logView(user.id, hymn.id);
  }
}, [user, hymn]);
```

---

### **3. Update EnhancedAudioContext**

**When audio starts playing:**

```javascript
import UserInteractionService from '../services/UserInteractionService';

const handlePlayPause = async () => {
  // ... existing code
  
  if (!isPlaying) {
    // Starting playback
    if (user && currentHymn) {
      await UserInteractionService.logAudioPlay(
        user.id,
        currentHymn.id,
        currentAudioFile?.id
      );
    }
  }
  
  // ... rest of code
};
```

---

### **4. Update UserDataService (Favorites)**

**When user adds favorite:**

```javascript
import UserInteractionService from './UserInteractionService';

static async addFavorite(hymnId) {
  // ... existing code to add to favorites
  
  // Log to user_interactions
  const { data: { user } } = await SupabaseService.getCurrentUser();
  if (user) {
    await UserInteractionService.logFavorite(user.id, hymnId);
  }
}

static async removeFavorite(hymnId) {
  // ... existing code to remove from favorites
  
  // Remove from user_interactions
  const { data: { user } } = await SupabaseService.getCurrentUser();
  if (user) {
    await UserInteractionService.removeFavorite(user.id, hymnId);
  }
}
```

---

## 📊 Expected Results

After implementation, User Detail Modal will show:

✅ **Total Interactions**: 150
✅ **Favorites**: 25
✅ **Audio Plays**: 45
✅ **Most Played Audio Hymns**: 
   - #1: Amazing Grace (12 plays)
   - #2: How Great Thou Art (8 plays)
   - #3: Holy Holy Holy (7 plays)

✅ **Recent Activity**:
   - "Amazing Grace" - 2 hours ago
   - "Blessed Assurance" - 5 hours ago
   - etc.

---

## 🚀 Implementation Steps

1. **Create UserInteractionService.js**
2. **Import in HymnDetailScreen** - Log views
3. **Import in EnhancedAudioContext** - Log audio plays
4. **Update UserDataService** - Log favorites
5. **Test with one user** - Check if data appears in Supabase
6. **Verify in Admin Panel** - Stats should populate
7. **Deploy to production**

---

## 📝 Notes

- Logging is **non-blocking** - errors don't affect user experience
- Guest users are NOT tracked (privacy + performance)
- Interactions are logged in **real-time**
- Old data: Won't have historical data for existing users
- Privacy: Only logged-in users are tracked

---

## ✅ Benefits

1. **Admin Insights** - See which hymns are most popular
2. **User Support** - Know what user was doing when issue occurred
3. **Content Decisions** - Which hymns need more audio?
4. **Engagement Metrics** - Track app usage patterns
5. **Personalization** - Future: Recommend hymns based on history

---

**Priority:** Medium (non-critical but valuable for admin panel)  
**Effort:** ~30 minutes to implement  
**Impact:** Makes User Detail Modal actually useful!

---

**Want me to implement this now?** 🚀



