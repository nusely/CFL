import { supabase, TABLES, SUBSCRIPTION_STATUS, INTERACTION_TYPES } from '../config/supabase';

class SupabaseService {
  // Authentication methods
  async signUp(email, password, firstName, lastName, planType = 'individual', familyName = '') {
    try {
      // Determine subscription status based on plan type
      let subscriptionStatus = SUBSCRIPTION_STATUS.INDIVIDUAL;
      if (planType === 'family') {
        subscriptionStatus = 'family';
      } else if (planType === 'premium') {
        subscriptionStatus = SUBSCRIPTION_STATUS.PREMIUM;
      }

      console.log(`📝 Signing up user with planType: ${planType}, subscriptionStatus: ${subscriptionStatus}`);

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
            subscription_status: subscriptionStatus,
            plan_type: planType,
            family_name: familyName,
          },
        },
      });

      if (error) throw error;

      // Create user profile manually (fallback if trigger fails)
      if (data.user) {
        console.log('✅ Auth user created:', data.user.email);
        
        try {
          // Try to create profile
          const profileResult = await this.createUserProfile(
            data.user.id, 
            email, 
            firstName, 
            lastName, 
            subscriptionStatus
          );
          
          if (profileResult.error) {
            console.warn('⚠️ Profile creation failed:', profileResult.error.message);
            console.log('ℹ️ User can still sign in, profile will be created on first login');
          } else {
            console.log('✅ User profile created successfully');
          }
        } catch (profileError) {
          // Don't fail signup if profile creation fails
          console.warn('⚠️ Profile creation error (non-fatal):', profileError.message);
        }
      }

      return { data, error: null };
    } catch (error) {
      console.error('❌ Sign up error:', error);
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
      // Don't log error if it's just "no session" - this is normal when logged out
      if (error.name !== 'AuthSessionMissingError') {
        console.error('Get current user error:', error);
      }
      return { user: null, error };
    }
  }

  // User profile methods
  // @deprecated - User profiles are now created automatically by database trigger
  // This method is kept for backward compatibility only
  async createUserProfile(userId, email, firstName, lastName, subscriptionStatus) {
    try {
      // Check if profile already exists (might be created by trigger)
      const { data: existingProfile } = await supabase
        .from(TABLES.USERS)
        .select('id')
        .eq('id', userId)
        .single();

      if (existingProfile) {
        console.log('✅ User profile already exists (created by trigger)');
        return { data: existingProfile, error: null };
      }

      // Create profile with only essential fields
      const { data, error } = await supabase
        .from(TABLES.USERS)
        .insert({
          id: userId,
          email,
          first_name: firstName,
          last_name: lastName,
          subscription_status: subscriptionStatus || SUBSCRIPTION_STATUS.INDIVIDUAL,
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Error creating user profile:', error);
        throw error;
      }

      // Create default user settings
      await this.createUserSettings(userId);

      return { data, error: null };
    } catch (error) {
      console.error('Create user profile error:', error);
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

      if (error) {
        // If no settings exist, create default settings
        if (error.code === 'PGRST116') {
          console.log('📝 No settings found for user, creating defaults...');
          const createResult = await this.createUserSettings(userId);
          if (createResult.error) {
            console.error('Failed to create default settings:', createResult.error);
            return { data: null, error: null };
          }
          return { data: createResult.data?.settings || null, error: null };
        }
        throw error;
      }
      return { data: data?.settings || null, error: null };
    } catch (error) {
      // Only log if it's not the "no rows" error
      if (error.code !== 'PGRST116') {
        console.error('Get user settings error:', error);
      }
      return { data: null, error };
    }
  }

  async updateUserSettings(userId, settings) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_SETTINGS)
        .upsert({
          user_id: userId,
          settings: settings,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        })
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Update user settings error:', error);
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

      if (error) {
        // If profile doesn't exist, create it
        if (error.code === 'PGRST116') {
          console.log('🔄 User profile not found, creating default profile...');
          const { data: userData } = await supabase.auth.getUser();
          if (userData.user) {
            await this.createUserProfile(
              userId, 
              userData.user.email, 
              userData.user.user_metadata?.first_name || 'User',
              userData.user.user_metadata?.last_name || 'User',
              SUBSCRIPTION_STATUS.INDIVIDUAL
            );
            // Try to get the profile again
            const { data: newData, error: newError } = await supabase
              .from(TABLES.USERS)
              .select('*')
              .eq('id', userId)
              .single();
            
            if (newError) throw newError;
            return { data: newData, error: null };
          }
        }
        throw error;
      }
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

  async resetPassword(email) {
    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'cflhymnal://reset-password',
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Reset password error:', error);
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

  async getUserFavorites(userId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_FAVORITES)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Get user favorites error:', error);
      return { data: null, error };
    }
  }

  async getUserActivity(userId, limit = 20) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_INTERACTIONS)
        .select('hymn_id, action_type, created_at')
        .eq('user_id', userId)
        .eq('action_type', 'view')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Get user activity error:', error);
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
  // @deprecated - User settings are now created automatically by database trigger
  // This method is kept for backward compatibility only
  async createUserSettings(userId) {
    try {
      const { data, error } = await supabase
        .from(TABLES.USER_SETTINGS)
        .upsert({
          user_id: userId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id',
          ignoreDuplicates: false
        })
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      // Don't log if it's just a duplicate - that means settings already exist
      if (error.code !== '23505') {
        console.error('Create user settings error:', error);
      }
      return { data: null, error };
    }
  }

  // Duplicate methods removed - using the ones above with better error handling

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

  // Get user's current playlist (queue)
  async getUserPlaylist(userId) {
    try {
      // Get playlist hymn IDs
      const { data: playlistItems, error: playlistError } = await supabase
        .from(TABLES.PLAYLIST_HYMNS)
        .select(`
          hymn_id,
          created_at,
          hymns (*)
        `)
        .eq('playlist_id', userId) // Using userId as playlist_id for simplicity
        .order('created_at', { ascending: true });

      if (playlistError) throw playlistError;

      if (!playlistItems || playlistItems.length === 0) {
        return [];
      }

      // Extract hymns from the joined data
      return playlistItems.map(item => item.hymns).filter(Boolean);
    } catch (error) {
      console.error('Get user playlist error:', error);
      return [];
    }
  }

  // Add hymn to user's current playlist
  async addToPlaylist(userId, hymnId) {
    try {
      // First, create a default playlist for the user if it doesn't exist
      const { data: existingPlaylist, error: playlistCheckError } = await supabase
        .from(TABLES.PLAYLISTS)
        .select('id')
        .eq('user_id', userId)
        .eq('name', 'My Playlist')
        .single();

      let playlistId;
      if (playlistCheckError || !existingPlaylist) {
        // Create default playlist
        const { data: newPlaylist, error: createError } = await supabase
          .from(TABLES.PLAYLISTS)
          .insert({
            user_id: userId,
            name: 'My Playlist',
            description: 'Default playlist for audio hymns'
          })
          .select('id')
          .single();

        if (createError) throw createError;
        playlistId = newPlaylist.id;
      } else {
        playlistId = existingPlaylist.id;
      }

      // Add hymn to playlist
      const { data, error } = await supabase
        .from(TABLES.PLAYLIST_HYMNS)
        .insert({
          playlist_id: playlistId,
          hymn_id: hymnId
        });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Add to playlist error:', error);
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
