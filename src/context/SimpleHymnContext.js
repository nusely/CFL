import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react';
import SupabaseService from '../services/SupabaseService';
import UserDataService from '../services/UserDataService';
import GuestRestrictionsService from '../services/GuestRestrictionsService';
import HymnCacheService from '../services/HymnCacheService';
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
  },
  syncStatus: 'idle', // 'idle', 'syncing', 'synced', 'error'
  hasUpdates: false, // Whether new hymns are available
  cacheInfo: null, // Cache metadata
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
  SET_SYNC_STATUS: 'SET_SYNC_STATUS',
  SET_HAS_UPDATES: 'SET_HAS_UPDATES',
  SET_CACHE_INFO: 'SET_CACHE_INFO',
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

    case ACTIONS.SET_SYNC_STATUS:
      return { ...state, syncStatus: action.payload };

    case ACTIONS.SET_HAS_UPDATES:
      return { ...state, hasUpdates: action.payload };

    case ACTIONS.SET_CACHE_INFO:
      return { ...state, cacheInfo: action.payload };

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

  // Load initial data - OPTIMIZED with caching
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        console.log('🚀 Loading initial data (OPTIMIZED with cache)...');
        
        // STEP 1: Try to load from cache first (INSTANT!)
        const cacheResult = await HymnCacheService.getCachedHymns();
        const isCacheValid = await HymnCacheService.isCacheValid();
        
        if (cacheResult.success && cacheResult.data && isCacheValid) {
          // ✅ CACHE HIT - Load instantly
          console.log(`⚡ INSTANT LOAD: Using cached hymns (${cacheResult.data.length} hymns)`);
          
          const { user } = await SupabaseService.getCurrentUser();
          
          if (user) {
            dispatch({ type: ACTIONS.SET_USER, payload: user });
            dispatch({ type: ACTIONS.SET_HYMNS, payload: cacheResult.data });
          } else {
            dispatch({ type: ACTIONS.SET_USER, payload: null });
            const guestHymns = GuestRestrictionsService.getGuestHymns(cacheResult.data);
            dispatch({ type: ACTIONS.SET_HYMNS, payload: guestHymns });
          }
          
          dispatch({ type: ACTIONS.SET_CACHE_INFO, payload: cacheResult.metadata });
          dispatch({ type: ACTIONS.SET_LOADING, payload: false });
          
          // STEP 2: Load user data in PARALLEL while syncing in background
          const userData = await UserDataService.initializeUserData();
          dispatch({ type: ACTIONS.SET_FAVORITES, payload: userData.favorites });
          dispatch({ type: ACTIONS.SET_RECENT, payload: userData.recent });
          dispatch({ type: ACTIONS.SET_SETTINGS, payload: userData.settings });
          dispatch({ type: ACTIONS.SET_DATA_SOURCE, payload: userData.source });
          
          // STEP 3: Background sync (check for updates)
          console.log('🔄 Starting background sync...');
          dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'syncing' });
          backgroundSync(user);
          
        } else {
          // ❌ CACHE MISS - Load from Supabase (first time)
          console.log('📡 No valid cache - Loading from Supabase...');
          dispatch({ type: ACTIONS.SET_LOADING, payload: true });
          
          // Load hymns and user data in PARALLEL
          const [hymnsResult, userResult, userData] = await Promise.all([
            SupabaseService.getHymns(),
            SupabaseService.getCurrentUser(),
            UserDataService.initializeUserData(),
          ]);
          
          if (hymnsResult.data && hymnsResult.data.length > 0) {
            const hymns = hymnsResult.data.map(hymn => ({
              ...hymn,
              hasAudio: hymn.has_audio || hymn.hasAudio || false,
              audioFile: hymn.audio_file || hymn.audioFile || null,
              audioUrl: hymn.audio_url || hymn.audioUrl || null,
              hasChorus: hymn.has_chorus || hymn.hasChorus || false,
              author: hymn.author || null,
              composer: hymn.composer || null,
            }));
            
            console.log(`✅ Loaded ${hymns.length} hymns from Supabase`);
            
            // Cache for next time
            await HymnCacheService.cacheHymns(hymns);
            
            if (userResult.user) {
              dispatch({ type: ACTIONS.SET_USER, payload: userResult.user });
              dispatch({ type: ACTIONS.SET_HYMNS, payload: hymns });
            } else {
              dispatch({ type: ACTIONS.SET_USER, payload: null });
              const guestHymns = GuestRestrictionsService.getGuestHymns(hymns);
              dispatch({ type: ACTIONS.SET_HYMNS, payload: guestHymns });
            }
            
            dispatch({ type: ACTIONS.SET_FAVORITES, payload: userData.favorites });
            dispatch({ type: ACTIONS.SET_RECENT, payload: userData.recent });
            dispatch({ type: ACTIONS.SET_SETTINGS, payload: userData.settings });
            dispatch({ type: ACTIONS.SET_DATA_SOURCE, payload: userData.source });
            dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'synced' });
          } else {
            console.error('❌ No hymns loaded from Supabase');
            dispatch({ type: ACTIONS.SET_HYMNS, payload: [] });
            dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'error' });
          }
          
          dispatch({ type: ACTIONS.SET_LOADING, payload: false });
        }
        
        console.log('✅ Initial data load complete');
        
      } catch (error) {
        console.error('❌ Error loading initial data:', error);
        dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
        dispatch({ type: ACTIONS.SET_HYMNS, payload: [] });
        dispatch({ type: ACTIONS.SET_LOADING, payload: false });
        dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'error' });
      }
    };

    // Background sync function
    const backgroundSync = async (user) => {
      try {
        console.log('🔄 Background sync: Checking for updates...');
        
        const { data: supabaseHymns, error } = await SupabaseService.getHymns();
        
        if (supabaseHymns && supabaseHymns.length > 0) {
          const hymns = supabaseHymns.map(hymn => ({
            ...hymn,
            hasAudio: hymn.has_audio || hymn.hasAudio || false,
            audioFile: hymn.audio_file || hymn.audioFile || null,
            audioUrl: hymn.audio_url || hymn.audioUrl || null,
            hasChorus: hymn.has_chorus || hymn.hasChorus || false,
            author: hymn.author || null,
            composer: hymn.composer || null,
          }));
          
          // Check if updates are available
          const hasUpdates = await HymnCacheService.hasUpdatesAvailable(hymns.length);
          
          if (hasUpdates) {
            console.log('🔔 New hymns detected! Updating cache...');
            await HymnCacheService.cacheHymns(hymns);
            
            // Update hymns in state
            if (user) {
              dispatch({ type: ACTIONS.SET_HYMNS, payload: hymns });
            } else {
              const guestHymns = GuestRestrictionsService.getGuestHymns(hymns);
              dispatch({ type: ACTIONS.SET_HYMNS, payload: guestHymns });
            }
            
            dispatch({ type: ACTIONS.SET_HAS_UPDATES, payload: true });
            console.log('✅ Cache updated with new hymns');
          } else {
            console.log('✅ No updates - cache is up to date');
          }
          
          dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'synced' });
        }
      } catch (error) {
        console.error('❌ Background sync error:', error);
        dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'error' });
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

  // Context value with optimized caching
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
    syncStatus: state.syncStatus,
    hasUpdates: state.hasUpdates,
    cacheInfo: state.cacheInfo,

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
        console.log('🔄 Manual refresh: Fetching latest hymns from Supabase...');
        dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'syncing' });
        
        const { data: supabaseHymns, error } = await SupabaseService.getHymns();
        
        if (supabaseHymns && supabaseHymns.length > 0) {
          const hymns = supabaseHymns.map(hymn => ({
            ...hymn,
            hasAudio: hymn.has_audio || hymn.hasAudio || false,
            audioFile: hymn.audio_file || hymn.audioFile || null,
            audioUrl: hymn.audio_url || hymn.audioUrl || null,
            hasChorus: hymn.has_chorus || hymn.hasChorus || false,
            author: hymn.author || null,
            composer: hymn.composer || null,
          }));
          
          // Update cache
          await HymnCacheService.cacheHymns(hymns);
          
          // Update state based on user type
          const { user } = await SupabaseService.getCurrentUser();
          if (user) {
            dispatch({ type: ACTIONS.SET_HYMNS, payload: hymns });
          } else {
            const guestHymns = GuestRestrictionsService.getGuestHymns(hymns);
            dispatch({ type: ACTIONS.SET_HYMNS, payload: guestHymns });
          }
          
          dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'synced' });
          dispatch({ type: ACTIONS.SET_HAS_UPDATES, payload: false });
          console.log(`✅ Refreshed ${hymns.length} hymns and updated cache`);
          return { success: true, count: hymns.length };
        }
        
        dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'error' });
        return { success: false, error: 'No hymns found' };
      } catch (error) {
        console.error('❌ Error refreshing hymns:', error);
        dispatch({ type: ACTIONS.SET_SYNC_STATUS, payload: 'error' });
        return { success: false, error };
      }
    },

    clearCache: async () => {
      try {
        console.log('🗑️ Clearing cache...');
        await HymnCacheService.clearCache();
        dispatch({ type: ACTIONS.SET_CACHE_INFO, payload: null });
        console.log('✅ Cache cleared');
        return { success: true };
      } catch (error) {
        console.error('❌ Error clearing cache:', error);
        return { success: false, error };
      }
    },

    getCacheInfo: async () => {
      const info = await HymnCacheService.getCacheInfo();
      return info;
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
