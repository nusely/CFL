import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { getAllHymns, getHymnsByCollection } from '../data';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SupabaseService from '../services/SupabaseService';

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
};

// Action types
const ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_HYMNS: 'SET_HYMNS',
  SET_FAVORITES: 'SET_FAVORITES',
  SET_RECENT: 'SET_RECENT',
  SET_SETTINGS: 'SET_SETTINGS',
  ADD_FAVORITE: 'ADD_FAVORITE',
  REMOVE_FAVORITE: 'REMOVE_FAVORITE',
  ADD_RECENT: 'ADD_RECENT',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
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

    case ACTIONS.ADD_FAVORITE:
      return { ...state, favorites: [...state.favorites, action.payload] };

    case ACTIONS.REMOVE_FAVORITE:
      return { ...state, favorites: state.favorites.filter(id => id !== action.payload) };

    case ACTIONS.ADD_RECENT:
      // Ensure uniqueness and limit size
      const newRecent = [action.payload, ...state.recent.filter(id => id !== action.payload)];
      return { ...state, recent: newRecent.slice(0, 20) }; // Keep last 20 recent hymns

    case ACTIONS.UPDATE_SETTINGS:
      return { ...state, settings: { ...state.settings, ...action.payload } };

    default:
      return state;
  }
};

// Context
const HymnContext = createContext();

// Provider component
export const HymnProvider = ({ children }) => {
  const [state, dispatch] = useReducer(hymnReducer, initialState);

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        dispatch({ type: ACTIONS.SET_LOADING, payload: true });
        
        // Load hymns from JSON files (fast and reliable)
        // Try to load hymns from Supabase first, fallback to local JSON
        let hymns = [];
        try {
          console.log('🔄 Attempting to load hymns from Supabase...');
          const { data: supabaseHymns, error } = await SupabaseService.getHymns();
          
          console.log('📊 Supabase response:', { 
            hasData: !!supabaseHymns, 
            count: supabaseHymns?.length,
            hasError: !!error 
          });
          
          if (error) {
            console.error('❌ Supabase error:', error);
            throw error;
          }
          
          if (supabaseHymns && supabaseHymns.length > 0) {
            console.log(`✅ Loaded ${supabaseHymns.length} hymns from Supabase`);
            hymns = supabaseHymns;
          } else {
            console.log('⚠️ No hymns in Supabase, using local JSON (196 hymns)');
            hymns = getAllHymns();
          }
        } catch (supabaseError) {
          console.error('⚠️ Supabase unavailable, using local JSON:', supabaseError);
          const localHymns = getAllHymns();
          console.log(`📁 Loaded ${localHymns.length} hymns from local JSON`);
          hymns = localHymns;
        }
        
        dispatch({ type: ACTIONS.SET_HYMNS, payload: hymns });
        
        // Load user data from AsyncStorage (persistent)
        const favorites = await getFavorites();
        dispatch({ type: ACTIONS.SET_FAVORITES, payload: favorites });
        
        const recent = await getRecentHymns();
        dispatch({ type: ACTIONS.SET_RECENT, payload: recent });
        
        const settings = await getSettings();
        dispatch({ type: ACTIONS.SET_SETTINGS, payload: settings });
        
        console.log('✅ Loaded all data successfully');
        
      } catch (error) {
        console.error('❌ Failed to load initial data:', error);
        dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
      } finally {
        dispatch({ type: ACTIONS.SET_LOADING, payload: false });
      }
    };

    loadInitialData();
  }, []);

  // Actions
  const refreshHymns = async () => {
    try {
      console.log('🔄 Refreshing hymns from Supabase...');
      dispatch({ type: ACTIONS.SET_LOADING, payload: true });
      const { data: supabaseHymns, error } = await SupabaseService.getHymns();
      
      console.log('📊 Refresh response:', { 
        hasData: !!supabaseHymns, 
        count: supabaseHymns?.length,
        hasError: !!error 
      });
      
      if (error) {
        console.error('❌ Refresh error:', error);
        throw error;
      }
      
      if (supabaseHymns && supabaseHymns.length > 0) {
        console.log(`✅ Refreshed ${supabaseHymns.length} hymns from Supabase`);
        dispatch({ type: ACTIONS.SET_HYMNS, payload: supabaseHymns });
      } else {
        console.warn('⚠️ No hymns returned from Supabase');
      }
    } catch (error) {
      console.error('❌ Failed to refresh hymns:', error);
    } finally {
      dispatch({ type: ACTIONS.SET_LOADING, payload: false });
    }
  };

  const toggleFavorite = async (hymnId) => {
    try {
      const isCurrentlyFavorite = state.favorites.includes(hymnId);
      
      // Update local storage
      if (isCurrentlyFavorite) {
        await removeFromFavorites(hymnId);
        dispatch({ type: ACTIONS.REMOVE_FAVORITE, payload: hymnId });
      } else {
        await addToFavorites(hymnId);
        dispatch({ type: ACTIONS.ADD_FAVORITE, payload: hymnId });
      }
      
      // Sync to Supabase if user is authenticated
      try {
        const { user } = await SupabaseService.getCurrentUser();
        if (user) {
          if (isCurrentlyFavorite) {
            await SupabaseService.removeFavorite(user.id, hymnId);
            console.log('✅ Removed favorite from Supabase');
          } else {
            await SupabaseService.addFavorite(user.id, hymnId);
            console.log('✅ Added favorite to Supabase');
          }
        } else {
          console.log('ℹ️ No user logged in, favorite saved locally only');
        }
      } catch (syncError) {
        console.warn('⚠️ Failed to sync favorite to Supabase:', syncError.message);
        // Continue anyway - local save succeeded
      }
    } catch (error) {
      console.error('❌ Failed to toggle favorite:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
    }
  };

  const addToRecentHymns = async (hymnId) => {
    try {
      await addToRecent(hymnId);
      dispatch({ type: ACTIONS.ADD_RECENT, payload: hymnId });
    } catch (error) {
      console.error('❌ Failed to add to recent:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
    }
  };

  const updateAppSettings = async (newSettings) => {
    try {
      await updateSettings(newSettings);
      dispatch({ type: ACTIONS.UPDATE_SETTINGS, payload: newSettings });
    } catch (error) {
      console.error('❌ Failed to update settings:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
    }
  };

  const getHymnById = (id) => {
    return state.hymns.find(hymn => hymn.id === id);
  };

  const getFavoriteHymns = () => {
    return state.hymns.filter(hymn => state.favorites.includes(hymn.id));
  };

  const getRecentHymns = () => {
    return state.recent.map(id => getHymnById(id)).filter(Boolean);
  };

  const value = {
    ...state,
    refreshHymns,
    toggleFavorite,
    addToRecentHymns,
    updateAppSettings,
    getHymnById,
    getFavoriteHymns,
    getRecentHymns,
  };

  return <HymnContext.Provider value={value}>{children}</HymnContext.Provider>;
};

export const useHymn = () => {
  const context = useContext(HymnContext);
  if (context === undefined) {
    throw new Error('useHymn must be used within a HymnProvider');
  }
  return context;
};

// AsyncStorage helper functions
const getFavorites = async () => {
  try {
    const favorites = await AsyncStorage.getItem('favorites');
    return favorites ? JSON.parse(favorites) : [];
  } catch (error) {
    console.error('❌ Failed to get favorites:', error);
    return [];
  }
};

const addToFavorites = async (hymnId) => {
  try {
    const favorites = await getFavorites();
    if (!favorites.includes(hymnId)) {
      favorites.push(hymnId);
      await AsyncStorage.setItem('favorites', JSON.stringify(favorites));
    }
  } catch (error) {
    console.error('❌ Failed to add favorite:', error);
  }
};

const removeFromFavorites = async (hymnId) => {
  try {
    const favorites = await getFavorites();
    const updatedFavorites = favorites.filter(id => id !== hymnId);
    await AsyncStorage.setItem('favorites', JSON.stringify(updatedFavorites));
  } catch (error) {
    console.error('❌ Failed to remove favorite:', error);
  }
};

const getRecentHymns = async () => {
  try {
    const recent = await AsyncStorage.getItem('recent');
    return recent ? JSON.parse(recent) : [];
  } catch (error) {
    console.error('❌ Failed to get recent hymns:', error);
    return [];
  }
};

const addToRecent = async (hymnId) => {
  try {
    const recent = await getRecentHymns();
    const newRecent = [hymnId, ...recent.filter(id => id !== hymnId)].slice(0, 20);
    await AsyncStorage.setItem('recent', JSON.stringify(newRecent));
  } catch (error) {
    console.error('❌ Failed to add to recent:', error);
  }
};

const getSettings = async () => {
  try {
    const settings = await AsyncStorage.getItem('settings');
    return settings ? JSON.parse(settings) : {
      isDarkMode: false,
      fontSize: 'medium',
      showVerseNumbers: true,
      showChorus: true,
      autoScroll: false,
    };
  } catch (error) {
    console.error('❌ Failed to get settings:', error);
    return {
      isDarkMode: false,
      fontSize: 'medium',
      showVerseNumbers: true,
      showChorus: true,
      autoScroll: false,
    };
  }
};

const updateSettings = async (newSettings) => {
  try {
    const currentSettings = await getSettings();
    const updatedSettings = { ...currentSettings, ...newSettings };
    await AsyncStorage.setItem('settings', JSON.stringify(updatedSettings));
  } catch (error) {
    console.error('❌ Failed to update settings:', error);
  }
};