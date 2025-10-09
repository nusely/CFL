import React, { createContext, useContext, useReducer, useEffect } from 'react';
import SupabaseService from '../services/SupabaseService';
import UserDataService from '../services/UserDataService';
import GuestRestrictionsService from '../services/GuestRestrictionsService';
import { useAuth } from './AuthContext';

// Initial state
const initialState = {
  hymns: [],
  favorites: [],
  recent: [],
  settings: {
    isDarkMode: false,
    fontSize: 'medium',
    showVerseNumbers: true,
    showChorus: true,
    autoScroll: false,
  },
  isLoading: true,
  error: null,
  dataSource: null, // 'database', 'local', or 'default'
  user: null, // Current user (null = guest)
  isGuest: true, // Whether user is a guest (not logged in)
  userStats: {
    hymnsViewed: 0,
    hymnsFavorited: 0,
    totalGuestHymns: 50
  }
};

// Action types
const ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_HYMNS: 'SET_HYMNS',
  SET_FAVORITES: 'SET_FAVORITES',
  SET_RECENT: 'SET_RECENT',
  SET_SETTINGS: 'SET_SETTINGS',
  SET_DATA_SOURCE: 'SET_DATA_SOURCE',
  SET_USER: 'SET_USER',
  SET_USER_STATS: 'SET_USER_STATS',
  ADD_FAVORITE: 'ADD_FAVORITE',
  REMOVE_FAVORITE: 'REMOVE_FAVORITE',
  ADD_RECENT: 'ADD_RECENT',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
  RELOAD_ALL_DATA: 'RELOAD_ALL_DATA',
};

// Reducer
const hymnReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.SET_LOADING:
      return { ...state, isLoading: action.payload };

    case ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, isLoading: false };

    case ACTIONS.SET_HYMNS:
      return { ...state, hymns: action.payload };

    case ACTIONS.SET_FAVORITES:
      return { ...state, favorites: action.payload };

    case ACTIONS.SET_RECENT:
      return { ...state, recent: action.payload };

    case ACTIONS.SET_SETTINGS:
      return { ...state, settings: { ...state.settings, ...action.payload } };

    case ACTIONS.SET_DATA_SOURCE:
      return { ...state, dataSource: action.payload };

    case ACTIONS.SET_USER:
      return { 
        ...state, 
        user: action.payload,
        isGuest: !action.payload // Guest if no user
      };

    case ACTIONS.SET_USER_STATS:
      return { ...state, userStats: { ...state.userStats, ...action.payload } };

    case ACTIONS.ADD_FAVORITE:
      return { ...state, favorites: [...state.favorites, action.payload] };

    case ACTIONS.REMOVE_FAVORITE:
      return { ...state, favorites: state.favorites.filter(id => id !== action.payload) };

    case ACTIONS.ADD_RECENT:
      const newRecent = [action.payload, ...state.recent.filter(id => id !== action.payload)];
      return { ...state, recent: newRecent.slice(0, 20) };

    case ACTIONS.UPDATE_SETTINGS:
      return { ...state, settings: { ...state.settings, ...action.payload } };

    case ACTIONS.RELOAD_ALL_DATA:
      return {
        ...state,
        favorites: action.payload.favorites,
        recent: action.payload.recent,
        settings: action.payload.settings,
        dataSource: action.payload.source,
      };

    default:
      return state;
  }
};

// Context
const HymnContext = createContext();

// Provider component
export const HymnProvider = ({ children }) => {
  const [state, dispatch] = useReducer(hymnReducer, initialState);
  const { user: authUser } = useAuth();

  // Load initial data - Database-first approach
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        dispatch({ type: ACTIONS.SET_LOADING, payload: true });
        
        console.log('🚀 Loading initial data (Database-First)...');
        
        // STEP 1: Load hymns from Supabase (prioritize database)
        let hymns = [];
        try {
          console.log('🔄 Loading hymns from Supabase...');
          const { data: supabaseHymns, error } = await SupabaseService.getHymns();
          
          if (supabaseHymns && supabaseHymns.length > 0) {
            console.log(`✅ Loaded ${supabaseHymns.length} hymns from Supabase`);
            console.log('🔍 DEBUG: First 3 hymns from Supabase:', supabaseHymns.slice(0, 3).map(h => ({
              id: h.id,
              title: h.title,
              number: h.number,
              collection: h.collection,
              author: h.author,
              composer: h.composer
            })));
            
            // Map database fields to app format
            hymns = supabaseHymns.map(hymn => ({
              ...hymn,
              hasAudio: hymn.has_audio || hymn.hasAudio || false,
              audioFile: hymn.audio_file || hymn.audioFile || null,
              audioUrl: hymn.audio_url || hymn.audioUrl || null,
              hasChorus: hymn.has_chorus || hymn.hasChorus || false,
              author: hymn.author || null,
              composer: hymn.composer || null,
            }));
          } else {
            console.log('⚠️ No hymns in Supabase');
            hymns = [];
          }
        } catch (error) {
          console.error('❌ Supabase error loading hymns:', error.message);
          // Show error to user - don't fallback to local JSON with mismatched IDs
          hymns = [];
        }
        
        // STEP 2: Check if user is logged in and apply guest restrictions
        const { user } = await SupabaseService.getCurrentUser();
        
        if (user) {
          // LOGGED-IN USER: Full access to all hymns
          console.log(`👤 Logged-in user: ${user.email}`);
          dispatch({ type: ACTIONS.SET_USER, payload: user });
          dispatch({ type: ACTIONS.SET_HYMNS, payload: hymns });
        } else {
          // GUEST USER: Limited to 50 hymns
          console.log('👤 Guest user: Limited to 50 hymns');
          dispatch({ type: ACTIONS.SET_USER, payload: null });
          const guestHymns = GuestRestrictionsService.getGuestHymns(hymns); // Pass Supabase hymns
          dispatch({ type: ACTIONS.SET_HYMNS, payload: guestHymns });
          console.log(`🎯 Guest hymns: ${guestHymns.length} hymns available`);
        }
        
        // STEP 3: Load user data using UserDataService (Database-First)
        console.log('🔄 Loading user data (favorites, recent, settings)...');
        const userData = await UserDataService.initializeUserData();
        
        console.log(`✅ User data loaded from: ${userData.source}`);
        console.log(`   - Favorites: ${userData.favorites.length}`);
        console.log(`   - Recent: ${userData.recent.length}`);
        
        dispatch({ type: ACTIONS.SET_FAVORITES, payload: userData.favorites });
        dispatch({ type: ACTIONS.SET_RECENT, payload: userData.recent });
        dispatch({ type: ACTIONS.SET_SETTINGS, payload: userData.settings });
        dispatch({ type: ACTIONS.SET_DATA_SOURCE, payload: userData.source });
        
        dispatch({ type: ACTIONS.SET_LOADING, payload: false });
        console.log('✅ Initial data load complete');
        
      } catch (error) {
        console.error('❌ Error loading initial data:', error);
        dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
        
        // NO FALLBACK TO LOCAL JSON - Supabase is the only source
        console.error('❌ CRITICAL: Cannot load hymns from Supabase. App requires database connection.');
        dispatch({ type: ACTIONS.SET_HYMNS, payload: [] });
        dispatch({ type: ACTIONS.SET_LOADING, payload: false });
      }
    };

    loadInitialData();
  }, []);

  // Handle auth state changes (login/logout)
  useEffect(() => {
    const handleAuthChange = async () => {
      try {
        console.log('🔄 Auth state changed, updating hymns...');
        
        // Get all hymns from database/local
        let allHymns = [];
        try {
          const { data: supabaseHymns, error } = await SupabaseService.getHymns();
          if (supabaseHymns && supabaseHymns.length > 0) {
            console.log('🔍 DEBUG: First hymn from Supabase:', supabaseHymns[0]);
            allHymns = supabaseHymns.map(hymn => ({
              ...hymn,
              hasAudio: hymn.has_audio || hymn.hasAudio || false,
              audioFile: hymn.audio_file || hymn.audioFile || null,
              audioUrl: hymn.audio_url || hymn.audioUrl || null,
              hasChorus: hymn.has_chorus || hymn.hasChorus || false,
              author: hymn.author || null,
              composer: hymn.composer || null,
            }));
          } else {
            console.error('❌ No hymns loaded from Supabase');
            allHymns = [];
          }
        } catch (error) {
          console.error('❌ Error loading hymns from Supabase:', error);
          allHymns = [];
        }

        if (authUser) {
          // USER LOGGED IN: Full access to all hymns + reload user data from database
          console.log(`👤 User logged in: ${authUser.email} - Full access to ${allHymns.length} hymns`);
          dispatch({ type: ACTIONS.SET_USER, payload: authUser });
          dispatch({ type: ACTIONS.SET_HYMNS, payload: allHymns });
          
          // CRITICAL: Reload user data from database when user logs in
          console.log('🔄 Reloading user data from database after login...');
          
          // Small delay to ensure Supabase session is fully established
          await new Promise(resolve => setTimeout(resolve, 500));
          
          const userData = await UserDataService.initializeUserData();
          console.log(`✅ User data reloaded from: ${userData.source}`);
          console.log(`   - Favorites: ${userData.favorites.length}`);
          console.log(`   - Recent: ${userData.recent.length}`);
          
          dispatch({ type: ACTIONS.SET_FAVORITES, payload: userData.favorites });
          dispatch({ type: ACTIONS.SET_RECENT, payload: userData.recent });
          dispatch({ type: ACTIONS.SET_SETTINGS, payload: userData.settings });
          dispatch({ type: ACTIONS.SET_DATA_SOURCE, payload: userData.source });
        } else {
          // USER LOGGED OUT: Limited to guest hymns + reload guest data
          console.log('👤 User logged out - Limited to guest hymns');
          dispatch({ type: ACTIONS.SET_USER, payload: null });
          const guestHymns = GuestRestrictionsService.getGuestHymns(allHymns); // Pass Supabase hymns
          dispatch({ type: ACTIONS.SET_HYMNS, payload: guestHymns });
          console.log(`🎯 Guest hymns: ${guestHymns.length} hymns available`);
          
          // Reload guest data when user logs out
          console.log('🔄 Reloading guest data after logout...');
          const userData = await UserDataService.initializeUserData();
          console.log(`✅ Guest data reloaded from: ${userData.source}`);
          
          dispatch({ type: ACTIONS.SET_FAVORITES, payload: userData.favorites });
          dispatch({ type: ACTIONS.SET_RECENT, payload: userData.recent });
          dispatch({ type: ACTIONS.SET_SETTINGS, payload: userData.settings });
          dispatch({ type: ACTIONS.SET_DATA_SOURCE, payload: userData.source });
        }
      } catch (error) {
        console.error('❌ Error handling auth change:', error);
      }
    };

    handleAuthChange();
  }, [authUser]);

  // Context value with database-first actions
  const value = {
    // State
    hymns: state.hymns,
    favorites: state.favorites,
    recent: state.recent,
    settings: state.settings,
    isLoading: state.isLoading,
    error: state.error,
    dataSource: state.dataSource,
    user: state.user,
    isGuest: state.isGuest,
    userStats: state.userStats,

    // Actions - Database-first
    toggleFavorite: async (hymnId) => {
      const isFavorite = state.favorites.includes(hymnId);
      
      if (isFavorite) {
        // Remove from favorites
        const result = await UserDataService.removeFavorite(hymnId);
        if (result.success) {
          dispatch({ type: ACTIONS.REMOVE_FAVORITE, payload: hymnId });
          console.log('✅ Removed from favorites:', hymnId);
        }
      } else {
        // Add to favorites
        const result = await UserDataService.addFavorite(hymnId);
        if (result.success) {
          dispatch({ type: ACTIONS.ADD_FAVORITE, payload: hymnId });
          console.log('✅ Added to favorites:', hymnId);
        }
      }
    },

    addToRecent: async (hymnId) => {
      // Add to recent
      const result = await UserDataService.addRecent(hymnId);
      if (result.success) {
        dispatch({ type: ACTIONS.ADD_RECENT, payload: hymnId });
      }
    },

    updateSettings: async (newSettings) => {
      // Update settings
      const result = await UserDataService.updateSettings(newSettings);
      if (result.success) {
        dispatch({ type: ACTIONS.UPDATE_SETTINGS, payload: newSettings });
        console.log('✅ Settings updated');
      }
    },

    clearAllData: async () => {
      // Clear all user data
      const result = await UserDataService.clearAllData();
      if (result.success) {
        dispatch({ type: ACTIONS.SET_FAVORITES, payload: [] });
        dispatch({ type: ACTIONS.SET_RECENT, payload: [] });
        dispatch({ type: ACTIONS.SET_SETTINGS, payload: initialState.settings });
        console.log('✅ All user data cleared from local storage');
        
        // Reload data from database if user is logged in
        const { user } = await SupabaseService.getCurrentUser();
        if (user) {
          console.log('🔄 Reloading data from database...');
          const reloadedData = await UserDataService.reloadFromDatabase();
          if (reloadedData) {
            dispatch({ type: ACTIONS.SET_FAVORITES, payload: reloadedData.favorites || [] });
            dispatch({ type: ACTIONS.SET_RECENT, payload: reloadedData.recent || [] });
            dispatch({ type: ACTIONS.SET_SETTINGS, payload: reloadedData.settings || initialState.settings });
            console.log('✅ Data reloaded from database');
          }
        }
      }
    },

    refreshHymns: async () => {
      try {
        console.log('🔄 Refreshing hymns from Supabase...');
        const { data: supabaseHymns, error } = await SupabaseService.getHymns();
        
        if (supabaseHymns && supabaseHymns.length > 0) {
          const hymns = supabaseHymns.map(hymn => ({
            ...hymn,
            hasAudio: hymn.has_audio || hymn.hasAudio || false,
            audioFile: hymn.audio_file || hymn.audioFile || null,
            audioUrl: hymn.audio_url || hymn.audioUrl || null,
            hasChorus: hymn.has_chorus || hymn.hasChorus || false,
          }));
          dispatch({ type: ACTIONS.SET_HYMNS, payload: hymns });
          console.log(`✅ Refreshed ${hymns.length} hymns`);
          return { success: true };
        }
      } catch (error) {
        console.error('❌ Error refreshing hymns:', error);
        return { success: false, error };
      }
    },

    reloadUserData: async () => {
      try {
        console.log('🔄 Reloading user data from database...');
        const userData = await UserDataService.reloadFromDatabase();
        
        dispatch({ 
          type: ACTIONS.RELOAD_ALL_DATA, 
          payload: userData 
        });
        
        console.log(`✅ User data reloaded from: ${userData.source}`);
        return { success: true };
      } catch (error) {
        console.error('❌ Error reloading user data:', error);
        return { success: false, error };
      }
    },

    // Utility functions
    getHymnById: (id) => {
      return state.hymns.find(hymn => hymn.id === id);
    },

    getHymnsByCollection: (collection) => {
      return state.hymns.filter(hymn => 
        hymn.collection?.toUpperCase() === collection?.toUpperCase()
      );
    },

    isFavorite: (hymnId) => {
      return state.favorites.includes(hymnId);
    },

    // Guest restriction methods
    isHymnAvailableToGuest: (hymn) => {
      return GuestRestrictionsService.isHymnAvailableToGuest(hymn);
    },

    isAudioAvailableToGuest: (hymn) => {
      return GuestRestrictionsService.isAudioAvailableToGuest(hymn);
    },

    getUpgradePrompt: (action, context) => {
      return GuestRestrictionsService.getUpgradePrompt(action, context);
    },

    shouldShowUpgradePrompt: (action) => {
      return GuestRestrictionsService.shouldShowUpgradePrompt(state.userStats, action);
    },

    updateUserStats: (stats) => {
      dispatch({ type: ACTIONS.SET_USER_STATS, payload: stats });
    },
  };

  return <HymnContext.Provider value={value}>{children}</HymnContext.Provider>;
};

// Custom hook to use the hymn context
export const useHymns = () => {
  const context = useContext(HymnContext);
  if (context === undefined) {
    throw new Error('useHymns must be used within a HymnProvider');
  }
  return context;
};

export default HymnContext;
