import { supabase, TABLES, SUBSCRIPTION_STATUS, INTERACTION_TYPES } from '../config/supabase';

class SupabaseService {
  // Authentication methods
  async signUp(email, password, subscriptionStatus = SUBSCRIPTION_STATUS.FREE) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;

      // Create user profile
      if (data.user) {
        await this.createUserProfile(data.user.id, email, subscriptionStatus);
      }

      return { data, error: null };
    } catch (error) {
      console.error('Sign up error:', error);
      return { data: null, error };
    }
  }

  async signIn(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error('Sign in error:', error);
      return { data: null, error };
    }
  }

  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Sign out error:', error);
      return { error };
    }
  }

  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return { user, error: null };
    } catch (error) {
      console.error('Get current user error:', error);
      return { user: null, error };
    }
  }

  // User profile methods
  async createUserProfile(userId, email, subscriptionStatus) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USERS)
        .insert({
          id: userId,
          email,
          subscription_status: subscriptionStatus,
        });

      if (error) throw error;

      // Create default user settings
      await this.createUserSettings(userId);

      return { data, error: null };
    } catch (error) {
      console.error('Create user profile error:', error);
      return { data: null, error };
    }
  }

  async getUserProfile(userId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USERS)
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Get user profile error:', error);
      return { data: null, error };
    }
  }

  async updateUserProfile(userId, updates) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USERS)
        .update(updates)
        .eq('id', userId);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Update user profile error:', error);
      return { data: null, error };
    }
  }

  // Hymn methods
  async getHymns(filters = {}) {
    try {
      let query = supabase
        .from(TABLES.HYMNS)
        .select('*')
        .order('collection', { ascending: true })
        .order('number', { ascending: true });

      // Apply filters
      if (filters.collection) {
        query = query.eq('collection', filters.collection);
      }

      if (filters.search) {
        query = query.or(`title.ilike.%${filters.search}%,number.ilike.%${filters.search}%`);
      }

      if (filters.themes && filters.themes.length > 0) {
        query = query.overlaps('themes', filters.themes);
      }

      if (filters.hasAudio !== undefined) {
        query = query.eq('has_audio', filters.hasAudio);
      }

      const { data, error } = await query;

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Get hymns error:', error);
      return { data: null, error };
    }
  }

  async getHymnById(hymnId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.HYMNS)
        .select('*')
        .eq('id', hymnId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Get hymn by ID error:', error);
      return { data: null, error };
    }
  }

  async createHymn(hymnData) {
    try {
      const { data, error } = await supabase
        .from(TABLES.HYMNS)
        .insert(hymnData);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Create hymn error:', error);
      return { data: null, error };
    }
  }

  async updateHymn(hymnId, updates) {
    try {
      const { data, error } = await supabase
        .from(TABLES.HYMNS)
        .update(updates)
        .eq('id', hymnId);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Update hymn error:', error);
      return { data: null, error };
    }
  }

  async deleteHymn(hymnId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.HYMNS)
        .delete()
        .eq('id', hymnId);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Delete hymn error:', error);
      return { data: null, error };
    }
  }

  // Favorites methods
  async getFavorites(userId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_FAVORITES)
        .select(`
          *,
          hymns (*)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Get favorites error:', error);
      return { data: null, error };
    }
  }

  async addFavorite(userId, hymnId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_FAVORITES)
        .insert({
          user_id: userId,
          hymn_id: hymnId,
        });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Add favorite error:', error);
      return { data: null, error };
    }
  }

  async removeFavorite(userId, hymnId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_FAVORITES)
        .delete()
        .eq('user_id', userId)
        .eq('hymn_id', hymnId);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Remove favorite error:', error);
      return { data: null, error };
    }
  }

  // User interactions (for analytics)
  async trackInteraction(userId, hymnId, actionType, metadata = {}) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_INTERACTIONS)
        .insert({
          user_id: userId,
          hymn_id: hymnId,
          action_type: actionType,
          metadata,
        });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Track interaction error:', error);
      return { data: null, error };
    }
  }

  // User settings
  async createUserSettings(userId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_SETTINGS)
        .insert({
          user_id: userId,
        });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Create user settings error:', error);
      return { data: null, error };
    }
  }

  async getUserSettings(userId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_SETTINGS)
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Get user settings error:', error);
      return { data: null, error };
    }
  }

  async updateUserSettings(userId, updates) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_SETTINGS)
        .update(updates)
        .eq('user_id', userId);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Update user settings error:', error);
      return { data: null, error };
    }
  }

  // Playlists
  async getPlaylists(userId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.PLAYLISTS)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Get playlists error:', error);
      return { data: null, error };
    }
  }

  async createPlaylist(userId, name, description = '') {
    try {
      const { data, error } = await supabase
        .from(TABLES.PLAYLISTS)
        .insert({
          user_id: userId,
          name,
          description,
        });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Create playlist error:', error);
      return { data: null, error };
    }
  }

  async addHymnToPlaylist(playlistId, hymnId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.PLAYLIST_HYMNS)
        .insert({
          playlist_id: playlistId,
          hymn_id: hymnId,
        });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Add hymn to playlist error:', error);
      return { data: null, error };
    }
  }

  // Bulk operations for admin
  async bulkCreateHymns(hymnsData) {
    try {
      const { data, error } = await supabase
        .from(TABLES.HYMNS)
        .insert(hymnsData);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Bulk create hymns error:', error);
      return { data: null, error };
    }
  }
}

export default new SupabaseService();
