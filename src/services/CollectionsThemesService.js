import { supabase } from '../config/supabase';

class CollectionsThemesService {
  constructor() {
    this.collections = [];
    this.themes = [];
    this.isLoaded = false;
  }

  // Load collections and themes from Supabase
  async loadCollectionsAndThemes() {
    try {
      console.log('🎨 Loading collections and themes from Supabase...');

      const [collectionsResult, themesResult] = await Promise.all([
        supabase
          .from('collections')
          .select('*')
          .eq('is_active', true)
          .order('order_index'),
        
        supabase
          .from('themes')
          .select('*')
          .eq('is_active', true)
          .order('order_index')
      ]);

      if (collectionsResult.error) throw collectionsResult.error;
      if (themesResult.error) throw themesResult.error;

      this.collections = collectionsResult.data || [];
      this.themes = themesResult.data || [];
      this.isLoaded = true;

      console.log('✅ Collections and themes loaded:', {
        collections: this.collections.length,
        themes: this.themes.length
      });

      return {
        collections: this.collections,
        themes: this.themes
      };
    } catch (error) {
      console.error('❌ Error loading collections and themes:', error);
      
      // Fallback to default data
      return this.getDefaultCollectionsAndThemes();
    }
  }

  // Get default collections if database fails
  getDefaultCollectionsAndThemes() {
    const defaultCollections = [
      { id: 1, name: 'LIS', display_name: 'Lamb\'s Inspiring Hymns', color: '#10B981', icon: 'book' },
      { id: 2, name: 'TAB', display_name: 'Tabernacle Hymns', color: '#3B82F6', icon: 'music' },
      { id: 3, name: 'HYMN B', display_name: 'Hymn Book', color: '#8B5CF6', icon: 'book-open' },
      { id: 4, name: 'OTHERS', display_name: 'Other Hymns', color: 'rgb(231, 199, 19)', icon: 'more-horizontal' }
    ];

    const defaultThemes = [
      { id: 1, name: 'worship', display_name: 'Worship & Praise', color: '#FF6347' },
      { id: 2, name: 'prayer', display_name: 'Prayer & Devotion', color: '#4169E1' },
      { id: 3, name: 'atonement', display_name: 'Atonement', color: '#8B0000' },
      { id: 4, name: 'salvation', display_name: 'Salvation', color: '#32CD32' },
      { id: 5, name: 'grace', display_name: 'Grace', color: '#FF69B4' }
    ];

    this.collections = defaultCollections;
    this.themes = defaultThemes;
    this.isLoaded = true;

    return {
      collections: this.collections,
      themes: this.themes
    };
  }

  // Get collections
  getCollections() {
    return this.collections;
  }

  // Get themes
  getThemes() {
    return this.themes;
  }

  // Get collection by name
  getCollectionByName(name) {
    return this.collections.find(c => 
      c.name.toLowerCase() === name.toLowerCase() || 
      c.display_name.toLowerCase() === name.toLowerCase()
    );
  }

  // Get theme by name
  getThemeByName(name) {
    return this.themes.find(t => 
      t.name.toLowerCase() === name.toLowerCase() || 
      t.display_name.toLowerCase() === name.toLowerCase()
    );
  }

  // Get theme color
  getThemeColor(themeName) {
    const theme = this.getThemeByName(themeName);
    return theme ? theme.color : '#6B7280';
  }

  // Get collection color
  getCollectionColor(collectionName) {
    const collection = this.getCollectionByName(collectionName);
    return collection ? collection.color : '#6B7280';
  }

  // Format theme display name
  formatThemeName(themeName) {
    const theme = this.getThemeByName(themeName);
    return theme ? theme.display_name : themeName;
  }

  // Format collection display name
  formatCollectionName(collectionName) {
    const collection = this.getCollectionByName(collectionName);
    return collection ? collection.display_name : collectionName;
  }

  // Check if data is loaded
  isDataLoaded() {
    return this.isLoaded;
  }

  // Refresh data
  async refresh() {
    this.isLoaded = false;
    return await this.loadCollectionsAndThemes();
  }
}

// Export singleton instance
export default new CollectionsThemesService();
