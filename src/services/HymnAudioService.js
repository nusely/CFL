/**
 * Hymn Audio Service
 * Handles loading and managing multiple audio files for hymns
 */

import { supabase } from '../config/supabase';

class HymnAudioService {
  /**
   * Get all audio files for a specific hymn
   * @param {number} hymnId - The hymn ID
   * @returns {Promise<Array>} Array of audio files
   */
  static async getAudioFilesForHymn(hymnId) {
    try {
      const { data, error } = await supabase
        .from('hymn_audio_files')
        .select('*')
        .eq('hymn_id', hymnId)
        .eq('is_active', true)
        .order('audio_order', { ascending: true });

      if (error) {
        console.error('❌ Error loading audio files:', error);
        return [];
      }

      console.log(`✅ Loaded ${data?.length || 0} audio files for hymn ${hymnId}`);
      return data || [];
    } catch (error) {
      console.error('❌ Error in getAudioFilesForHymn:', error);
      return [];
    }
  }

  /**
   * Get primary audio for a hymn (backward compatibility)
   * @param {number} hymnId - The hymn ID
   * @returns {Promise<Object|null>} Primary audio file or null
   */
  static async getPrimaryAudio(hymnId) {
    try {
      const { data, error } = await supabase
        .from('hymn_audio_files')
        .select('*')
        .eq('hymn_id', hymnId)
        .eq('audio_type', 'primary')
        .eq('is_active', true)
        .single();

      if (error) {
        // No primary audio found
        return null;
      }

      return data;
    } catch (error) {
      console.error('❌ Error in getPrimaryAudio:', error);
      return null;
    }
  }

  /**
   * Get all hymns with their audio counts
   * Useful for displaying audio badges on hymn lists
   * @returns {Promise<Object>} Map of hymnId -> audio count
   */
  static async getAudioCountsForAllHymns() {
    try {
      const { data, error } = await supabase
        .from('hymn_audio_files')
        .select('hymn_id')
        .eq('is_active', true);

      if (error) {
        console.error('❌ Error loading audio counts:', error);
        return {};
      }

      // Count audio files per hymn
      const counts = {};
      data?.forEach(item => {
        counts[item.hymn_id] = (counts[item.hymn_id] || 0) + 1;
      });

      console.log(`✅ Loaded audio counts for ${Object.keys(counts).length} hymns`);
      return counts;
    } catch (error) {
      console.error('❌ Error in getAudioCountsForAllHymns:', error);
      return {};
    }
  }

  /**
   * Format audio label for display
   * @param {Object} audioFile - Audio file object
   * @returns {string} Formatted label
   */
  static formatAudioLabel(audioFile) {
    if (!audioFile) return 'Unknown';
    
    // If has custom label, use it
    if (audioFile.audio_label) {
      return audioFile.audio_label;
    }

    // Default labels
    if (audioFile.audio_type === 'primary') {
      return 'Original';
    }

    // For secondary, use order number
    const secNumber = audioFile.audio_order - 1;
    return `Secondary ${secNumber}`;
  }

  /**
   * Get audio icon emoji based on type
   * @param {Object} audioFile - Audio file object
   * @returns {string} Emoji
   */
  static getAudioIcon(audioFile) {
    if (!audioFile) return '🎵';
    return audioFile.audio_type === 'primary' ? '🎵' : '🎼';
  }
}

export default HymnAudioService;


