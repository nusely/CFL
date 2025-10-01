import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys
const STORAGE_KEYS = {
  FAVORITES: 'hymn_favorites',
  RECENT: 'hymn_recent',
  SETTINGS: 'hymn_settings',
};

// Favorites management
export const getFavorites = async () => {
  try {
    const favorites = await AsyncStorage.getItem(STORAGE_KEYS.FAVORITES);
    return favorites ? JSON.parse(favorites) : [];
  } catch (error) {
    console.error('Error getting favorites:', error);
    return [];
  }
};

export const addToFavorites = async (hymnId) => {
  try {
    const favorites = await getFavorites();
    if (!favorites.includes(hymnId)) {
      favorites.push(hymnId);
      await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favorites));
    }
    return favorites;
  } catch (error) {
    console.error('Error adding to favorites:', error);
    return [];
  }
};

export const removeFromFavorites = async (hymnId) => {
  try {
    const favorites = await getFavorites();
    const updatedFavorites = favorites.filter(id => id !== hymnId);
    await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(updatedFavorites));
    return updatedFavorites;
  } catch (error) {
    console.error('Error removing from favorites:', error);
    return [];
  }
};

export const isFavorite = async (hymnId) => {
  try {
    const favorites = await getFavorites();
    return favorites.includes(hymnId);
  } catch (error) {
    console.error('Error checking favorite status:', error);
    return false;
  }
};

// Recent hymns management
export const getRecentHymns = async (limit = 10) => {
  try {
    const recent = await AsyncStorage.getItem(STORAGE_KEYS.RECENT);
    const recentList = recent ? JSON.parse(recent) : [];
    return recentList.slice(0, limit);
  } catch (error) {
    console.error('Error getting recent hymns:', error);
    return [];
  }
};

export const addToRecent = async (hymnId) => {
  try {
    const recent = await getRecentHymns(50); // Get more than needed
    const updatedRecent = [hymnId, ...recent.filter(id => id !== hymnId)];
    await AsyncStorage.setItem(STORAGE_KEYS.RECENT, JSON.stringify(updatedRecent));
    return updatedRecent;
  } catch (error) {
    console.error('Error adding to recent:', error);
    return [];
  }
};

export const clearRecent = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.RECENT);
    return [];
  } catch (error) {
    console.error('Error clearing recent:', error);
    return [];
  }
};

// Settings management
export const getSettings = async () => {
  try {
    const settings = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    return settings ? JSON.parse(settings) : {
      isDarkMode: false,
      fontSize: 'medium',
      showVerseNumbers: true,
      showChorus: true,
      autoScroll: false,
    };
  } catch (error) {
    console.error('Error getting settings:', error);
    return {
      isDarkMode: false,
      fontSize: 'medium',
      showVerseNumbers: true,
      showChorus: true,
      autoScroll: false,
    };
  }
};

export const updateSettings = async (newSettings) => {
  try {
    const currentSettings = await getSettings();
    const updatedSettings = { ...currentSettings, ...newSettings };
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updatedSettings));
    return updatedSettings;
  } catch (error) {
    console.error('Error updating settings:', error);
    return currentSettings;
  }
};

// Clear all data
export const clearAllData = async () => {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.FAVORITES,
      STORAGE_KEYS.RECENT,
      STORAGE_KEYS.SETTINGS,
    ]);
    return true;
  } catch (error) {
    console.error('Error clearing all data:', error);
    return false;
  }
};
