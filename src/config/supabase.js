import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Your Supabase project credentials
const supabaseUrl = 'https://afqdelwszavqcrzxdbvp.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmcWRlbHdzemF2cWNyenhkYnZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3NDEyNDEsImV4cCI6MjA3NTMxNzI0MX0.LrS06OAaC5EW9STkuMrgggn1lkkWKa8RlNvWfzqmykE';

// Create Supabase client with AsyncStorage for React Native
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Use AsyncStorage for session persistence in React Native
    storage: AsyncStorage,
    // Enable automatic token refresh
    autoRefreshToken: true,
    // Persist session in AsyncStorage
    persistSession: true,
    // Detect session from URL (for deep linking)
    detectSessionInUrl: false,
  },
});

// Database table names (for easy reference)
export const TABLES = {
  USERS: 'users',
  HYMNS: 'hymns',
  COLLECTIONS: 'collections',
  USER_FAVORITES: 'user_favorites',
  PLAYLISTS: 'playlists',
  PLAYLIST_HYMNS: 'playlist_hymns',
  USER_INTERACTIONS: 'user_hymn_interactions',
  USER_SETTINGS: 'user_settings',
};

// Subscription status constants
export const SUBSCRIPTION_STATUS = {
  INDIVIDUAL: 'individual', // $1.99/month - All features, single user
  PREMIUM: 'premium',       // Manual only - Owner/admin access, all features
  FAMILY: 'family',         // $9.99/month - All features, up to 6 members
};

// Action types for user interactions
export const INTERACTION_TYPES = {
  VIEW: 'view',
  FAVORITE: 'favorite',
  UNFAVORITE: 'unfavorite',
  PLAY: 'play',
  SEARCH: 'search',
  DOWNLOAD: 'download',
};

// Collection names
export const COLLECTIONS = {
  LIS: 'LIS',
  TAB: 'TAB',
  HYMN_B: 'HYMN_B',
  OTHERS: 'OTHERS',
};

export default supabase;
