/**
 * GuestRestrictionsService - Manages freemium restrictions
 * 
 * GUEST USERS (Not logged in - FREE):
 * ✅ Access to ALL features:
 *    - Favorites (local only)
 *    - Playlists (local only)
 *    - Search
 *    - Offline access (local)
 * 
 * ⚠️ Content Limits:
 *    - Limited to 50 hymns total
 *    - 10 audio samples maximum
 *    - No "Featured Hymn"
 *    - No "Hymn of the Day"
 *    - No cloud sync
 * 
 * LOGGED-IN USERS (Individual $1.99/month, Family $9.99/month, Premium):
 * ✅ All features + unlimited content:
 *    - 600+ hymns
 *    - Unlimited audio
 *    - Featured Hymn
 *    - Hymn of the Day
 *    - Cloud sync across devices
 */

// No longer using local JSON - all hymns come from Supabase

class GuestRestrictionsService {
  // Guest hymn limits - Take first N hymns that exist (50 total target)
  static GUEST_HYMNS = {
    LIS: { start: 31, count: 20 },       // LIS: Start at #31, take first 20 that exist
    TAB: { start: 1, count: 20 },        // TAB: Start at #1, take first 20 that exist
    OTHERS: { start: 1, count: 10 },     // OTHERS: Start at #1, take first 10 that exist
    TOTAL: 50  // 20 + 20 + 10 = 50 hymns
  };

  // Free audio samples for guests - Maximum 10 hymns with audio
  static FREE_AUDIO_LIMIT = 10;

  /**
   * Get hymns available to guest users
   * NOTE: This should be called with Supabase hymns, not local JSON
   */
  static getGuestHymns(allHymns = []) {
    try {
      console.log('🎯 Getting guest hymns (limited to 50)...');
      
      // If no hymns provided, return empty array
      // (The context should pass Supabase hymns)
      if (!allHymns || allHymns.length === 0) {
        console.warn('⚠️ No hymns provided to getGuestHymns');
        return [];
      }
      
      // Get LIS hymns starting from #31, take first 20 that exist
      const allLisHymns = allHymns
        .filter(hymn => hymn.collection === 'LIS')
        .map(hymn => ({ ...hymn, numValue: parseInt(hymn.number) }))
        .filter(hymn => hymn.numValue >= this.GUEST_HYMNS.LIS.start)
        .sort((a, b) => a.numValue - b.numValue)
        .slice(0, this.GUEST_HYMNS.LIS.count);
      
      // Get TAB hymns starting from #1, take first 20 that exist
      const allTabHymns = allHymns
        .filter(hymn => hymn.collection === 'TAB')
        .map(hymn => ({ ...hymn, numValue: parseInt(hymn.number) }))
        .filter(hymn => hymn.numValue >= this.GUEST_HYMNS.TAB.start)
        .sort((a, b) => a.numValue - b.numValue)
        .slice(0, this.GUEST_HYMNS.TAB.count);
      
      // Get OTHERS hymns starting from #1, take first 10 that exist
      const allOthersHymns = allHymns
        .filter(hymn => hymn.collection === 'OTHERS' || hymn.collection === 'Others')
        .map(hymn => ({ ...hymn, numValue: parseInt(hymn.number) }))
        .filter(hymn => hymn.numValue >= this.GUEST_HYMNS.OTHERS.start)
        .sort((a, b) => a.numValue - b.numValue)
        .slice(0, this.GUEST_HYMNS.OTHERS.count);
      
      const guestHymns = [...allLisHymns, ...allTabHymns, ...allOthersHymns];
      
      console.log(`✅ Guest hymns: ${allLisHymns.length} LIS, ${allTabHymns.length} TAB, ${allOthersHymns.length} OTHERS = ${guestHymns.length} total`);
      
      return guestHymns;
    } catch (error) {
      console.error('❌ Error getting guest hymns:', error);
      return [];
    }
  }

  /**
   * Check if a hymn is available to guest users
   * NOTE: This is a simplified check based on starting points
   * For exact check, the hymn should be in the actual guest hymns list
   */
  static isHymnAvailableToGuest(hymn) {
    try {
      const num = parseInt(hymn.number);
      
      // LIS: Starting from #31 onwards (first 20 that exist)
      if (hymn.collection === 'LIS') {
        return num >= this.GUEST_HYMNS.LIS.start;
      }
      
      // TAB: Starting from #1 onwards (first 20 that exist)
      if (hymn.collection === 'TAB') {
        return num >= this.GUEST_HYMNS.TAB.start;
      }
      
      // OTHERS: Starting from #1 onwards (first 10 that exist)
      if (hymn.collection === 'OTHERS' || hymn.collection === 'Others') {
        return num >= this.GUEST_HYMNS.OTHERS.start;
      }
      
      // HYMN B - Not available to guests
      if (hymn.collection === 'HYMN B' || hymn.collection === 'HYMN_B') {
        return false;
      }
      
      return false;
    } catch (error) {
      console.error('❌ Error checking guest hymn availability:', error);
      return false;
    }
  }

  /**
   * Check if audio is available to guest users
   * Allows first 10 hymns with audio from the guest's available hymns
   */
  static isAudioAvailableToGuest(hymn, guestHymns = []) {
    try {
      // If no guestHymns provided, check if hymn is in the typical guest range
      // For a simple check without the full list
      if (!guestHymns || guestHymns.length === 0) {
        // Allow first 10 hymns with audio from LIS (starting from #31)
        const num = parseInt(hymn.number);
        if (hymn.collection === 'LIS' && num >= 31 && num <= 40) {
          return hymn.hasAudio || hymn.has_audio;
        }
        return false;
      }
      
      // Get all guest hymns with audio, sorted by number
      const guestHymnsWithAudio = guestHymns
        .filter(h => h.hasAudio || h.has_audio)
        .sort((a, b) => {
          // Sort by collection first (LIS, TAB, OTHERS), then by number
          if (a.collection !== b.collection) {
            const order = { 'LIS': 1, 'TAB': 2, 'OTHERS': 3, 'Others': 3 };
            return (order[a.collection] || 99) - (order[b.collection] || 99);
          }
          return parseInt(a.number) - parseInt(b.number);
        })
        .slice(0, this.FREE_AUDIO_LIMIT); // Take first 10
      
      // Check if the hymn is in the first 10 audio hymns
      return guestHymnsWithAudio.some(h => h.id === hymn.id);
    } catch (error) {
      console.error('❌ Error checking guest audio availability:', error);
      return false;
    }
  }

  /**
   * Get guest hymn stats
   */
  static getGuestStats(allHymns = []) {
    try {
      const guestHymns = this.getGuestHymns(allHymns);
      const lisCount = guestHymns.filter(h => h.collection === 'LIS').length;
      const tabCount = guestHymns.filter(h => h.collection === 'TAB').length;
      const othersCount = guestHymns.filter(h => h.collection === 'OTHERS' || h.collection === 'Others').length;
      const audioCount = guestHymns.filter(h => this.isAudioAvailableToGuest(h, guestHymns)).length;
      
      return {
        total: guestHymns.length,
        lis: lisCount,
        tab: tabCount,
        others: othersCount,
        audio: audioCount,
        audioLimit: this.FREE_AUDIO_LIMIT,
        limit: this.GUEST_HYMNS.TOTAL
      };
    } catch (error) {
      console.error('❌ Error getting guest stats:', error);
      return {
        total: 0,
        lis: 0,
        tab: 0,
        others: 0,
        audio: 0,
        audioLimit: this.FREE_AUDIO_LIMIT,
        limit: this.GUEST_HYMNS.TOTAL
      };
    }
  }

  /**
   * Get upgrade prompts based on user action
   */
  static getUpgradePrompt(action, context = {}) {
    const prompts = {
      lockedAudio: {
        title: '🔒 Audio Library (600+ organ recordings)',
        message: 'Sign up to unlock full audio access',
        buttons: ['Individual Plan', 'Family Plan', 'Maybe Later'],
        emphasize: 'organ recordings' // Not vocals!
      },
      
      lockedHymn: {
        title: '🎵 Unlock Full Hymnal',
        message: 'You\'ve reached the 50 hymn limit. Sign up to access 600+ hymns!',
        buttons: ['Individual Plan', 'Family Plan', 'Maybe Later']
      },
      
      after5Views: {
        title: '🎵 Enjoying CFL Hymnal?',
        message: 'You\'ve viewed 5 hymns! Sign up to unlock 600+ hymns and full audio.',
        buttons: ['Individual Plan', 'Family Plan', 'Maybe Later']
      },
      
      after3Favorites: {
        title: '💾 Love These Hymns?',
        message: 'Your favorites are saved locally. Sign up to sync across devices!',
        buttons: ['Individual Plan', 'Family Plan', 'Maybe Later']
      },
      
      viewedAll50: {
        title: '🎵 You\'ve Explored All Free Hymns!',
        message: 'Sign up to unlock 600+ more hymns and full audio library.',
        buttons: ['Individual Plan', 'Family Plan', 'Maybe Later']
      }
    };

    return prompts[action] || prompts.lockedAudio;
  }

  /**
   * Check if user should see upgrade prompt
   */
  static shouldShowUpgradePrompt(userStats, action) {
    try {
      const { hymnsViewed = 0, hymnsFavorited = 0, totalGuestHymns = 50 } = userStats;
      
      switch (action) {
        case 'after5Views':
          return hymnsViewed >= 5;
          
        case 'after3Favorites':
          return hymnsFavorited >= 3;
          
        case 'viewedAll50':
          return hymnsViewed >= totalGuestHymns;
          
        default:
          return false;
      }
    } catch (error) {
      console.error('❌ Error checking upgrade prompt:', error);
      return false;
    }
  }
}

export default GuestRestrictionsService;


