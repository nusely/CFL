import FamilyService from './FamilyService';

/**
 * SubscriptionService - Manages subscription access checks
 * 
 * Checks both individual and family subscriptions to determine premium access
 */

class SubscriptionService {
  /**
   * Check if user has premium access (individual subscription OR family subscription)
   * 
   * @param {object} user - User object with subscription_status
   * @param {object} family - Family object with subscription_status (optional)
   * @returns {object} { hasPremium: boolean, source: 'individual' | 'family' | null, expiresAt: string | null }
   */
  static async checkPremiumAccess(user, family = null) {
    try {
      // Check individual subscription first
      if (user && user.subscription_status === 'active') {
        console.log('✅ Premium access via individual subscription');
        return {
          hasPremium: true,
          source: 'individual',
          expiresAt: user.subscription_end_date || null,
        };
      }

      // Check family subscription
      if (family && family.subscription_status === 'active') {
        console.log('✅ Premium access via family subscription:', family.name);
        return {
          hasPremium: true,
          source: 'family',
          expiresAt: family.subscription_end_date || null,
          familyName: family.name,
          familyAdmin: family.isAdmin,
        };
      }

      // If user ID provided but no family info passed, fetch it
      if (user && user.id && !family) {
        const familyResult = await FamilyService.getUserFamily(user.id);
        if (familyResult.success && familyResult.data) {
          if (familyResult.data.subscription_status === 'active') {
            console.log('✅ Premium access via family subscription:', familyResult.data.name);
            return {
              hasPremium: true,
              source: 'family',
              expiresAt: familyResult.data.subscription_end_date || null,
              familyName: familyResult.data.name,
              familyAdmin: familyResult.data.isAdmin,
            };
          }
        }
      }

      // No premium access
      console.log('ℹ️ No premium subscription found (free tier)');
      return {
        hasPremium: false,
        source: null,
        expiresAt: null,
      };
    } catch (error) {
      console.error('❌ Error checking premium access:', error);
      return {
        hasPremium: false,
        source: null,
        expiresAt: null,
        error: error.message,
      };
    }
  }

  /**
   * Check if user should have full hymn access (logged in users always have full access)
   * Premium features (audio, cloud sync, etc.) require active subscription
   * 
   * @param {object} user - User object
   * @returns {boolean} - True if user has full hymn access
   */
  static hasFullHymnAccess(user) {
    // Logged-in users always have full hymn access (600+ hymns)
    // Guest users have limited access (50 hymns)
    return !!user;
  }

  /**
   * Check if user has premium audio access
   * 
   * @param {object} premiumAccess - Result from checkPremiumAccess()
   * @returns {boolean} - True if user has premium audio access
   */
  static hasAudioAccess(premiumAccess) {
    return premiumAccess?.hasPremium || false;
  }

  /**
   * Check if user has cloud sync access
   * 
   * @param {object} premiumAccess - Result from checkPremiumAccess()
   * @returns {boolean} - True if user has cloud sync access
   */
  static hasCloudSyncAccess(premiumAccess) {
    return premiumAccess?.hasPremium || false;
  }

  /**
   * Get subscription display text
   * 
   * @param {object} premiumAccess - Result from checkPremiumAccess()
   * @returns {string} - Display text for subscription status
   */
  static getSubscriptionDisplayText(premiumAccess) {
    if (!premiumAccess || !premiumAccess.hasPremium) {
      return 'Free Plan';
    }

    if (premiumAccess.source === 'individual') {
      return 'Premium (Individual)';
    }

    if (premiumAccess.source === 'family') {
      return `Premium (${premiumAccess.familyName || 'Family'})`;
    }

    return 'Free Plan';
  }

  /**
   * Get subscription badge color
   * 
   * @param {object} premiumAccess - Result from checkPremiumAccess()
   * @returns {string} - Color for subscription badge
   */
  static getSubscriptionBadgeColor(premiumAccess) {
    if (!premiumAccess || !premiumAccess.hasPremium) {
      return '#9CA3AF'; // Gray for free
    }

    if (premiumAccess.source === 'individual') {
      return '#3B82F6'; // Blue for individual
    }

    if (premiumAccess.source === 'family') {
      return '#8B5CF6'; // Purple for family
    }

    return '#9CA3AF'; // Default gray
  }

  /**
   * Get features available to user
   * 
   * @param {object} user - User object
   * @param {object} premiumAccess - Result from checkPremiumAccess()
   * @returns {object} - Object with boolean flags for each feature
   */
  static getAvailableFeatures(user, premiumAccess) {
    const isLoggedIn = !!user;
    const hasPremium = premiumAccess?.hasPremium || false;

    return {
      // Hymn Access
      fullHymnAccess: isLoggedIn, // Logged-in = 600+ hymns, Guest = 50 hymns
      
      // Premium Features (require active subscription)
      fullAudioAccess: hasPremium, // All 600+ organ recordings
      offlineDownloads: hasPremium, // Download hymns for offline use
      cloudSync: hasPremium, // Sync favorites/recent across devices
      noAds: hasPremium, // Ad-free experience (if ads implemented)
      prioritySupport: hasPremium, // Priority customer support
      
      // Family Features (requires family subscription)
      familySharing: premiumAccess?.source === 'family',
      familyManagement: premiumAccess?.source === 'family' && premiumAccess?.familyAdmin,
      
      // Free Features (available to everyone)
      basicFunctionality: true, // View hymns, add favorites (local), basic features
      limitedAudio: !hasPremium, // Only LIS #37 for guests, all for logged-in free users
    };
  }

  /**
   * Check if a specific feature is available to user
   * 
   * @param {string} feature - Feature name
   * @param {object} user - User object
   * @param {object} premiumAccess - Result from checkPremiumAccess()
   * @returns {boolean} - True if feature is available
   */
  static isFeatureAvailable(feature, user, premiumAccess) {
    const features = this.getAvailableFeatures(user, premiumAccess);
    return features[feature] || false;
  }
}

export default SubscriptionService;



