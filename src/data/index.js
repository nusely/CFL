import lisHymns from './lis-hymns.json';
import tabHymns from './tab-hymns.json';
import othersHymns from './others-hymns.json';
import collectionsIndex from './collections-index.json';

// Combine all hymns from different collections
const allHymns = [...lisHymns, ...tabHymns, ...othersHymns];

// Map themes to impact categories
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

// Export functions
export const getAllHymns = () => allHymns;

export const getHymnsByCollection = (collection) => {
  switch (collection.toLowerCase()) {
    case 'lis':
      return lisHymns;
    case 'tab':
      return tabHymns;
    case 'others':
      return othersHymns;
    default:
      return allHymns;
  }
};

export const getHymnById = (id) => {
  return allHymns.find(hymn => hymn.id === id);
};

export const getHymnByNumber = (number) => {
  return allHymns.find(hymn => hymn.number === number.toString());
};

export const getHymnsByCategory = (category) => {
  // For backward compatibility, treat category as collection
  return getHymnsByCollection(category);
};

export const getHymnsByTheme = (theme) => {
  return allHymns.filter(hymn => 
    hymn.themes && hymn.themes.some(t => t.toLowerCase().includes(theme.toLowerCase()))
  );
};

export const getHymnsByMood = (mood) => {
  return allHymns.filter(hymn => hymn.mood === mood);
};


export const searchHymns = (query) => {
  if (!query || query.trim() === '') return [];
  
  const searchTerm = query.toLowerCase();
  return allHymns.filter(hymn => 
    hymn.title.toLowerCase().includes(searchTerm) ||
    hymn.number.includes(searchTerm) ||
    hymn.author.toLowerCase().includes(searchTerm) ||
    hymn.composer.toLowerCase().includes(searchTerm) ||
    (hymn.verses && hymn.verses.some(verse => 
      verse.text.toLowerCase().includes(searchTerm)
    )) ||
    (hymn.chorus && hymn.chorus.text.toLowerCase().includes(searchTerm)) ||
    (hymn.themes && hymn.themes.some(theme => 
      theme.toLowerCase().includes(searchTerm)
    ))
  );
};

export const getCollections = () => {
  return Object.keys(collectionsIndex.collections);
};

export const getCollectionInfo = (collection) => {
  return collectionsIndex.collections[collection];
};

export const getThemes = () => {
  const themes = [...new Set(allHymns.flatMap(hymn => hymn.themes || []))];
  return themes.sort();
};

export const getMoods = () => {
  const moods = [...new Set(allHymns.map(hymn => hymn.mood))];
  return moods.sort();
};


export const getRecentHymns = (limit = 10) => {
  // This would typically come from storage, but for now return empty array
  return [];
};

// Audio-related functions
export const getHymnsWithAudio = () => {
  return allHymns.filter(hymn => hymn.hasAudio);
};

export const getHymnsWithoutAudio = () => {
  return allHymns.filter(hymn => !hymn.hasAudio);
};

export const setHymnAudioAvailable = (hymnId, hasAudio = true) => {
  // This would typically update the database/storage
  // For now, just return the hymn with updated audio status
  const hymn = getHymnById(hymnId);
  if (hymn) {
    return { ...hymn, hasAudio };
  }
  return null;
};