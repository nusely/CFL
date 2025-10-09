import { supabase } from '../config/supabase';

/**
 * Service for tracking user interactions with hymns for analytics
 */
class InteractionTrackingService {
  /**
   * Helper method to process hymn ID (convert to INTEGER)
   */
  _processHymnId(hymnId) {
    // Hymns table uses INTEGER IDs, so convert to integer
    const parsed = parseInt(hymnId);
    if (isNaN(parsed)) {
      console.warn('⚠️ Invalid hymn ID:', hymnId);
      return hymnId; // Return original if can't parse
    }
    return parsed;
  }
  /**
   * Track a hymn play
   * @param {string} userId - User ID
   * @param {number} hymnId - Hymn ID
   * @param {number} audioFileId - Optional: Specific audio file ID (for multi-audio tracking)
   */
  async trackPlay(userId, hymnId, audioFileId = null) {
    if (!userId || !hymnId) {
      console.warn('⚠️ Cannot track play: missing userId or hymnId');
      return;
    }

    try {
      const insertData = {
        user_id: userId,
        hymn_id: this._processHymnId(hymnId),
        action_type: 'play',
        created_at: new Date().toISOString()
      };

      // Add audio_file_id if provided (for multi-audio tracking)
      if (audioFileId) {
        insertData.audio_file_id = audioFileId;
      }

      const { error } = await supabase
        .from('user_hymn_interactions')
        .insert(insertData);

      if (error) {
        console.error('❌ Error tracking play:', error);
      } else {
        console.log('✅ Play tracked:', { userId, hymnId, audioFileId: audioFileId || 'N/A' });
      }
    } catch (error) {
      console.error('❌ Error tracking play:', error);
    }
  }

  /**
   * Track a hymn download
   * @param {string} userId - User ID
   * @param {number} hymnId - Hymn ID
   */
  async trackDownload(userId, hymnId) {
    if (!userId || !hymnId) {
      console.warn('⚠️ Cannot track download: missing userId or hymnId');
      return;
    }

    try {
      const { error } = await supabase
        .from('user_hymn_interactions')
        .insert({
          user_id: userId,
          hymn_id: this._processHymnId(hymnId),
          action_type: 'download',
          created_at: new Date().toISOString()
        });

      if (error) {
        console.error('❌ Error tracking download:', error);
      } else {
        console.log('✅ Download tracked:', { userId, hymnId });
      }
    } catch (error) {
      console.error('❌ Error tracking download:', error);
    }
  }

  /**
   * Track a hymn being favorited
   * @param {string} userId - User ID
   * @param {number} hymnId - Hymn ID
   */
  async trackFavorite(userId, hymnId) {
    if (!userId || !hymnId) {
      console.warn('⚠️ Cannot track favorite: missing userId or hymnId');
      return;
    }

    try {
      const { error } = await supabase
        .from('user_hymn_interactions')
        .insert({
          user_id: userId,
          hymn_id: this._processHymnId(hymnId),
          action_type: 'favorite',
          created_at: new Date().toISOString()
        });

      if (error) {
        console.error('❌ Error tracking favorite:', error);
      } else {
        console.log('✅ Favorite tracked:', { userId, hymnId });
      }
    } catch (error) {
      console.error('❌ Error tracking favorite:', error);
    }
  }

  /**
   * Track a hymn view
   * @param {string} userId - User ID
   * @param {number} hymnId - Hymn ID
   */
  async trackView(userId, hymnId) {
    if (!userId || !hymnId) {
      console.warn('⚠️ Cannot track view: missing userId or hymnId');
      return;
    }

    try {
      const { error } = await supabase
        .from('user_hymn_interactions')
        .insert({
          user_id: userId,
          hymn_id: this._processHymnId(hymnId),
          action_type: 'view',
          created_at: new Date().toISOString()
        });

      if (error) {
        console.error('❌ Error tracking view:', error);
      } else {
        console.log('✅ View tracked:', { userId, hymnId });
      }
    } catch (error) {
      console.error('❌ Error tracking view:', error);
    }
  }

  /**
   * Batch track multiple interactions (for offline sync)
   * @param {Array} interactions - Array of interaction objects
   */
  async batchTrack(interactions) {
    if (!interactions || interactions.length === 0) {
      return;
    }

    try {
      const { error } = await supabase
        .from('user_hymn_interactions')
        .insert(interactions);

      if (error) {
        console.error('❌ Error batch tracking interactions:', error);
      } else {
        console.log(`✅ Batch tracked ${interactions.length} interactions`);
      }
    } catch (error) {
      console.error('❌ Error batch tracking interactions:', error);
    }
  }
}

export default new InteractionTrackingService();

