// ⚠️ DEPRECATED: This file only exists for backward compatibility
// ⚠️ ALL HYMN DATA NOW COMES FROM SUPABASE
// ⚠️ DO NOT USE THESE FUNCTIONS IN NEW CODE

// Import only collections index (no hymn data)
let collectionsIndex;
try {
  collectionsIndex = require('./collections-index.json');
} catch (error) {
  collectionsIndex = { collections: {} };
}

// Empty array - no local hymns anymore
const allHymns = [];

// Map themes to impact categories (kept for backward compatibility)
const getImpactFromThemes = (themes) => {
  if (!themes || !Array.isArray(themes)) return 'worship';
  
  const themeString = themes.join(' ').toLowerCase();
  if (themeString.includes('healing') || themeString.includes('comfort')) return 'healing';
  if (themeString.includes('joy') || themeString.includes('celebration')) return 'joy';
  if (themeString.includes('protection') || themeString.includes('safety')) return 'protection';
  if (themeString.includes('forgiveness') || themeString.includes('mercy')) return 'forgiveness';
  if (themeString.includes('atonement') || themeString.includes('sacrifice')) return 'atonement';
  if (themeString.includes('hope') || themeString.includes('faith')) return 'hope';
  if (themeString.includes('trouble') || themeString.includes('suffering')) return 'trouble';
  return 'worship';
};

// DEPRECATED: Returns empty array - use SupabaseService.getHymns() instead
export const getAllHymns = () => {
  console.warn('⚠️ getAllHymns() is deprecated. Use SupabaseService.getHymns() instead.');
  return [];
};

// DEPRECATED: Returns empty array - use SupabaseService.getHymns() with filtering instead
export const getHymnsByCollection = (collection) => {
  console.warn('⚠️ getHymnsByCollection() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return [];
};

// DEPRECATED: Returns null - use SupabaseService.getHymns() with filtering instead
export const getHymnById = (id) => {
  console.warn('⚠️ getHymnById() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return null;
};

// DEPRECATED: Returns null - use SupabaseService.getHymns() with filtering instead
export const getHymnByNumber = (number) => {
  console.warn('⚠️ getHymnByNumber() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return null;
};

// DEPRECATED: Returns empty array - use SupabaseService.getHymns() with filtering instead
export const getHymnsByCategory = (category) => {
  console.warn('⚠️ getHymnsByCategory() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return [];
};

// DEPRECATED: Returns empty array - use SupabaseService.getHymns() with filtering instead
export const getHymnsByTheme = (theme) => {
  console.warn('⚠️ getHymnsByTheme() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return [];
};

// DEPRECATED: Returns empty array - use SupabaseService.getHymns() with filtering instead
export const getHymnsByMood = (mood) => {
  console.warn('⚠️ getHymnsByMood() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return [];
};

// DEPRECATED: Returns empty array - use SupabaseService.getHymns() with filtering instead
export const searchHymns = (query) => {
  console.warn('⚠️ searchHymns() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return [];
};

// Collections info - still valid
export const getCollections = () => {
  return Object.keys(collectionsIndex.collections);
};

export const getCollectionInfo = (collection) => {
  return collectionsIndex.collections[collection];
};

// DEPRECATED: Returns empty array - themes should come from Supabase
export const getThemes = () => {
  console.warn('⚠️ getThemes() is deprecated. Use CollectionsThemesService.getThemes() instead.');
  return [];
};

// DEPRECATED: Returns empty array - moods should come from Supabase
export const getMoods = () => {
  console.warn('⚠️ getMoods() is deprecated.');
  return [];
};

// DEPRECATED: Returns empty array - use UserDataService instead
export const getRecentHymns = (limit = 10) => {
  console.warn('⚠️ getRecentHymns() is deprecated. Use UserDataService instead.');
  return [];
};

// Audio-related functions - DEPRECATED
export const getHymnsWithAudio = () => {
  console.warn('⚠️ getHymnsWithAudio() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return [];
};

export const getHymnsWithoutAudio = () => {
  console.warn('⚠️ getHymnsWithoutAudio() is deprecated. Use SupabaseService.getHymns() with filtering instead.');
  return [];
};

export const setHymnAudioAvailable = (hymnId, hasAudio = true) => {
  console.warn('⚠️ setHymnAudioAvailable() is deprecated.');
  return null;
};
