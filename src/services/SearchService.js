// Enhanced Search Service with advanced filtering and sorting
class SearchService {
  constructor() {
    this.defaultFilters = {
      collections: [],
      themes: [],
      hasAudio: null,
      sortBy: 'title',
      sortOrder: 'asc',
    };
  }

  // Main search function with filters
  searchHymns(hymns, query, filters = this.defaultFilters) {
    let results = [...hymns];

    // Apply text search
    if (query && query.trim()) {
      results = this.applyTextSearch(results, query.trim());
    }

    // Apply filters
    results = this.applyFilters(results, filters);

    // Apply sorting
    results = this.applySorting(results, filters.sortBy, filters.sortOrder);

    return results;
  }

  // Text search across multiple fields
  applyTextSearch(hymns, query) {
    const searchTerm = query.toLowerCase();
    
    return hymns.filter(hymn => {
      // Search in title
      if (hymn.title && hymn.title.toLowerCase().includes(searchTerm)) {
        return true;
      }

      // Search in number
      if (hymn.number && hymn.number.toLowerCase().includes(searchTerm)) {
        return true;
      }

      // Search in author/composer
      if (hymn.author && hymn.author.toLowerCase().includes(searchTerm)) {
        return true;
      }
      if (hymn.composer && hymn.composer.toLowerCase().includes(searchTerm)) {
        return true;
      }

      // Search in verses
      if (hymn.verses && hymn.verses.some(verse => 
        verse.text && verse.text.toLowerCase().includes(searchTerm)
      )) {
        return true;
      }

      // Search in chorus
      if (hymn.chorus && hymn.chorus.text && 
          hymn.chorus.text.toLowerCase().includes(searchTerm)) {
        return true;
      }

      // Search in themes
      if (hymn.themes && hymn.themes.some(theme => 
        theme.toLowerCase().includes(searchTerm)
      )) {
        return true;
      }

      return false;
    });
  }

  // Apply collection, theme, and audio filters
  applyFilters(hymns, filters) {
    let results = [...hymns];

    // Filter by collections
    if (filters.collections && filters.collections.length > 0) {
      results = results.filter(hymn => 
        filters.collections.includes(hymn.collection)
      );
    }

    // Filter by themes
    if (filters.themes && filters.themes.length > 0) {
      results = results.filter(hymn => 
        hymn.themes && hymn.themes.some(theme => 
          filters.themes.includes(theme)
        )
      );
    }

    // Filter by audio availability
    if (filters.hasAudio !== null) {
      results = results.filter(hymn => 
        filters.hasAudio ? hymn.hasAudio : !hymn.hasAudio
      );
    }

    return results;
  }

  // Apply sorting
  applySorting(hymns, sortBy, sortOrder) {
    const results = [...hymns];
    
    results.sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case 'title':
          aValue = a.title || '';
          bValue = b.title || '';
          break;
        case 'number':
          aValue = parseInt(a.number) || 0;
          bValue = parseInt(b.number) || 0;
          break;
        case 'author':
          aValue = a.author || '';
          bValue = b.author || '';
          break;
        case 'collection':
          aValue = a.collection || '';
          bValue = b.collection || '';
          break;
        default:
          aValue = a.title || '';
          bValue = b.title || '';
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) {
        return sortOrder === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortOrder === 'asc' ? 1 : -1;
      }
      return 0;
    });

    return results;
  }

  // Get available filter options
  getFilterOptions(hymns) {
    const collections = [...new Set(hymns.map(hymn => hymn.collection))].sort();
    const themes = [...new Set(hymns.flatMap(hymn => hymn.themes || []))].sort();
    
    return {
      collections,
      themes,
    };
  }

  // Get search suggestions based on query
  getSearchSuggestions(hymns, query, limit = 5) {
    if (!query || query.length < 2) return [];

    const suggestions = [];
    const searchTerm = query.toLowerCase();

    // Get title suggestions
    const titleMatches = hymns
      .filter(hymn => hymn.title && hymn.title.toLowerCase().includes(searchTerm))
      .slice(0, limit)
      .map(hymn => ({
        type: 'title',
        text: hymn.title,
        hymn: hymn,
      }));

    // Get theme suggestions
    const themeMatches = hymns
      .flatMap(hymn => hymn.themes || [])
      .filter(theme => theme.toLowerCase().includes(searchTerm))
      .slice(0, limit)
      .map(theme => ({
        type: 'theme',
        text: theme,
      }));

    suggestions.push(...titleMatches, ...themeMatches);
    
    return suggestions.slice(0, limit);
  }

  // Get search statistics
  getSearchStats(hymns, query, filters) {
    const totalHymns = hymns.length;
    const filteredResults = this.searchHymns(hymns, query, filters);
    const filteredCount = filteredResults.length;

    return {
      totalHymns,
      filteredCount,
      hasFilters: this.hasActiveFilters(filters),
      hasQuery: query && query.trim().length > 0,
    };
  }

  // Check if any filters are active
  hasActiveFilters(filters) {
    return (
      (filters.collections && filters.collections.length > 0) ||
      (filters.themes && filters.themes.length > 0) ||
      filters.hasAudio !== null
    );
  }

  // Clear all filters
  clearFilters() {
    return { ...this.defaultFilters };
  }

  // Get recent searches (for future implementation)
  getRecentSearches() {
    // This would typically come from AsyncStorage
    return [];
  }

  // Save search to recent (for future implementation)
  saveRecentSearch(query) {
    // This would save to AsyncStorage
    console.log('Saving recent search:', query);
  }
}

export default new SearchService();
