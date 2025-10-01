import React, { createContext, useContext, useReducer, useEffect } from 'react';
import DatabaseService from '../services/DatabaseService';
import RobustMigrationService from '../services/RobustMigrationService';
import DatabaseTestService from '../services/DatabaseTestService';
import { getAllHymns, getHymnsByCollection } from '../data';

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
      return { ...state, hymns: action.payload, isLoading: false };
    
    case ACTIONS.SET_FAVORITES:
      return { ...state, favorites: action.payload };
    
    case ACTIONS.SET_RECENT:
      return { ...state, recent: action.payload };
    
    case ACTIONS.SET_SETTINGS:
      return { ...state, settings: action.payload };
    
    case ACTIONS.ADD_FAVORITE:
      return { 
        ...state, 
        favorites: [...state.favorites, action.payload] 
      };
    
    case ACTIONS.REMOVE_FAVORITE:
      return { 
        ...state, 
        favorites: state.favorites.filter(id => id !== action.payload) 
      };
    
    case ACTIONS.ADD_RECENT:
      const newRecent = [action.payload, ...state.recent.filter(id => id !== action.payload)];
      return { ...state, recent: newRecent };
    
    case ACTIONS.UPDATE_SETTINGS:
      return { 
        ...state, 
        settings: { ...state.settings, ...action.payload } 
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

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        dispatch({ type: ACTIONS.SET_LOADING, payload: true });
        
        // Test database first
        const dbTest = await DatabaseTestService.testDatabase();
        if (!dbTest) {
          throw new Error('Database test failed');
        }
        
        // Initialize database
        await DatabaseService.init();
        
        // Check if data needs migration
        const hymnCount = await DatabaseService.db.getFirstAsync('SELECT COUNT(*) as count FROM hymns');
        
        if (!hymnCount || hymnCount.count === 0) {
          console.log('🔄 Database not migrated, starting robust migration...');
          try {
            const migrationStats = await RobustMigrationService.migrateAllData();
            console.log('📊 Migration stats:', migrationStats);
          } catch (migrationError) {
            console.error('❌ Migration failed, falling back to static data:', migrationError);
            // Fallback to static data
            const staticHymns = getAllHymns();
            dispatch({ type: ACTIONS.SET_HYMNS, payload: staticHymns });
            dispatch({ type: ACTIONS.SET_LOADING, payload: false });
            return;
          }
        }
        
        // Try to load hymns from database
        try {
          const hymns = await DatabaseService.getAllHymns();
          if (hymns && hymns.length > 0) {
            dispatch({ type: ACTIONS.SET_HYMNS, payload: hymns });
            
            // Load favorites from database
            const favorites = await DatabaseService.getFavorites();
            const favoriteIds = favorites.map(f => f.id);
            dispatch({ type: ACTIONS.SET_FAVORITES, payload: favoriteIds });
            
            // Load recent hymns from database
            const recent = await DatabaseService.getRecentHymns();
            const recentIds = recent.map(r => r.id);
            dispatch({ type: ACTIONS.SET_RECENT, payload: recentIds });
            
            // Load settings from database
            const settings = {
              isDarkMode: await DatabaseService.getSetting('theme', 'light') === 'dark',
              fontSize: await DatabaseService.getSetting('font_size', 'medium'),
              showVerseNumbers: await DatabaseService.getSetting('show_verse_numbers', 'true') === 'true',
              showChorus: await DatabaseService.getSetting('show_chorus', 'true') === 'true',
              autoScroll: await DatabaseService.getSetting('auto_scroll', 'false') === 'true',
            };
            dispatch({ type: ACTIONS.SET_SETTINGS, payload: settings });
          } else {
            throw new Error('No hymns found in database');
          }
        } catch (dbError) {
          console.error('❌ Database load failed, using static data:', dbError);
          // Fallback to static data
          const staticHymns = getAllHymns();
          dispatch({ type: ACTIONS.SET_HYMNS, payload: staticHymns });
        }
        
        dispatch({ type: ACTIONS.SET_LOADING, payload: false });
        
      } catch (error) {
        console.error('❌ Failed to load initial data, using fallback:', error);
        
        // Fallback to static data
        try {
          const staticHymns = getAllHymns();
          dispatch({ type: ACTIONS.SET_HYMNS, payload: staticHymns });
          dispatch({ type: ACTIONS.SET_LOADING, payload: false });
        } catch (fallbackError) {
          console.error('❌ Fallback also failed:', fallbackError);
          dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to load hymn data' });
        }
      }
    };

    loadInitialData();
  }, []);

  // Actions
  const toggleFavorite = async (hymnId) => {
    try {
      const isCurrentlyFavorite = state.favorites.includes(hymnId);
      
      if (isCurrentlyFavorite) {
        await DatabaseService.removeFromFavorites(hymnId);
        dispatch({ type: ACTIONS.REMOVE_FAVORITE, payload: hymnId });
      } else {
        await DatabaseService.addToFavorites(hymnId);
        dispatch({ type: ACTIONS.ADD_FAVORITE, payload: hymnId });
      }
    } catch (error) {
      console.error('❌ Failed to toggle favorite:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
    }
  };

  const addToRecentHymns = async (hymnId) => {
    try {
      await DatabaseService.addToRecent(hymnId);
      dispatch({ type: ACTIONS.ADD_RECENT, payload: hymnId });
    } catch (error) {
      console.error('❌ Failed to add to recent:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
    }
  };

  const updateAppSettings = async (newSettings) => {
    try {
      // Update settings in database
      for (const [key, value] of Object.entries(newSettings)) {
        await DatabaseService.setSetting(key, value);
      }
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
    toggleFavorite,
    addToRecentHymns,
    updateAppSettings,
    getHymnById,
    getFavoriteHymns,
    getRecentHymns,
  };

  return (
    <HymnContext.Provider value={value}>
      {children}
    </HymnContext.Provider>
  );
};

// Hook to use the context
export const useHymn = () => {
  const context = useContext(HymnContext);
  if (!context) {
    throw new Error('useHymn must be used within a HymnProvider');
  }
  return context;
};

export default HymnContext;
