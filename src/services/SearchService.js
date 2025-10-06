import CacheService from './CacheService';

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
    this.cacheService = CacheService;
  }

  // Main search function with filters and caching
  async searchHymns(hymns, query, filters = this.defaultFilters) {
    // Check cache first
    const cacheKey = `search_${JSON.stringify({ query, filters })}`;
    const cachedResults = await this.cacheService.get(cacheKey);
    
    if (cachedResults) {
      console.log('Using cached search results for:', query);
      return cachedResults;
    }

    let results = [...hymns];

    // Apply text search
    if (query && query.trim()) {
      results = this.applyTextSearch(results, query.trim());
    }

    // Apply filters
    results = this.applyFilters(results, filters);

    // Apply sorting
    results = this.applySorting(results, filters.sortBy, filters.sortOrder);

    // Cache the results
    await this.cacheService.set(cacheKey, results, 60 * 60 * 1000); // 1 hour cache

    return results;
  }

  // Text search across multiple fields with better ranking
  applyTextSearch(hymns, query) {
    const searchTerm = query.toLowerCase();
    
    // Score and filter hymns based on search relevance
    const scoredHymns = hymns.map(hymn => {
      let score = 0;
      let matched = false;

      // High priority: Exact title match
      if (hymn.title && hymn.title.toLowerCase().includes(searchTerm)) {
        score += 100;
        matched = true;
        
        // Bonus for exact title match
        if (hymn.title.toLowerCase() === searchTerm) {
          score += 50;
        }
        
        // Bonus for title starting with search term
        if (hymn.title.toLowerCase().startsWith(searchTerm)) {
          score += 30;
        }
      }

      // Medium priority: Number match
      if (hymn.number && hymn.number.toLowerCase().includes(searchTerm)) {
        score += 80;
        matched = true;
      }

      // Medium priority: Author/composer match
      if (hymn.author && hymn.author.toLowerCase().includes(searchTerm)) {
        score += 60;
        matched = true;
      }
      if (hymn.composer && hymn.composer.toLowerCase().includes(searchTerm)) {
        score += 60;
        matched = true;
      }

      // Low priority: Theme match
      if (hymn.themes && hymn.themes.some(theme => 
        theme.toLowerCase().includes(searchTerm)
      )) {
        score += 40;
        matched = true;
      }

      // Very low priority: Verse/chorus content (only if query is longer)
      if (searchTerm.length >= 4) {
        if (hymn.verses && hymn.verses.some(verse => 
          verse.text && verse.text.toLowerCase().includes(searchTerm)
        )) {
          score += 20;
          matched = true;
        }

        if (hymn.chorus && hymn.chorus.text && 
            hymn.chorus.text.toLowerCase().includes(searchTerm)) {
          score += 20;
          matched = true;
        }
      }

      return { hymn, score, matched };
    });

    // Filter out non-matches and sort by score
    return scoredHymns
      .filter(item => item.matched)
      .sort((a, b) => b.score - a.score)
      .map(item => item.hymn);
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

  // Get search suggestions based on query with caching
  async getSearchSuggestions(hymns, query, limit = 5) {
    if (!query || query.length < 2) {
      // Return recent searches when no query
      const recentSearches = await this.getRecentSearches();
      return recentSearches.slice(0, limit).map(search => ({
        text: search,
        isRecent: true,
        type: 'recent',
      }));
    }

    const cacheKey = `suggestions_${query.toLowerCase()}`;
    const cachedSuggestions = await this.cacheService.get(cacheKey);
    
    if (cachedSuggestions) {
      return cachedSuggestions.slice(0, limit);
    }

    const suggestions = [];
    const searchTerm = query.toLowerCase();

    // Get title suggestions with better ranking
    const titleMatches = hymns
      .filter(hymn => hymn.title && hymn.title.toLowerCase().includes(searchTerm))
      .sort((a, b) => {
        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        const term = searchTerm;
        
        // Prioritize exact matches, then starts with, then contains
        if (aTitle === term && bTitle !== term) return -1;
        if (bTitle === term && aTitle !== term) return 1;
        if (aTitle.startsWith(term) && !bTitle.startsWith(term)) return -1;
        if (bTitle.startsWith(term) && !aTitle.startsWith(term)) return 1;
        
        return aTitle.localeCompare(bTitle);
      })
      .slice(0, limit)
      .map(hymn => ({
        type: 'title',
        text: hymn.title,
        hymn: hymn,
        isRecent: false,
      }));

    // Get theme suggestions
    const themeMatches = hymns
      .flatMap(hymn => hymn.themes || [])
      .filter(theme => theme.toLowerCase().includes(searchTerm))
      .slice(0, limit)
      .map(theme => ({
        type: 'theme',
        text: theme,
        isRecent: false,
      }));

    // Get author suggestions
    const authorMatches = hymns
      .filter(hymn => hymn.author && hymn.author.toLowerCase().includes(searchTerm))
      .slice(0, 2)
      .map(hymn => ({
        type: 'author',
        text: hymn.author,
        hymn: hymn,
        isRecent: false,
      }));

    suggestions.push(...titleMatches, ...themeMatches, ...authorMatches);
    
    const finalSuggestions = suggestions.slice(0, limit);
    
    // Cache suggestions
    await this.cacheService.set(cacheKey, finalSuggestions, 30 * 60 * 1000); // 30 minutes cache
    
    return finalSuggestions;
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

  // Get recent searches from AsyncStorage
  async getRecentSearches() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const recentSearches = await AsyncStorage.getItem('recent_searches');
      return recentSearches ? JSON.parse(recentSearches) : [];
    } catch (error) {
      console.error('Error getting recent searches:', error);
      return [];
    }
  }

  // Save search to recent searches
  async saveRecentSearch(query, hymns) {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const recentSearches = await this.getRecentSearches();
      
      // Find the first hymn that matches the search query
      const matchingHymn = this.findMatchingHymn(query, hymns);
      const hymnTitle = matchingHymn ? matchingHymn.title : query;
      
      // Remove if already exists and add to front
      const filtered = recentSearches.filter(search => search !== hymnTitle);
      const updated = [hymnTitle, ...filtered].slice(0, 10); // Keep only last 10
      
      console.log('Saving recent search:', query, '-> Hymn:', hymnTitle);
      console.log('Updated recent searches:', updated);
      
      await AsyncStorage.setItem('recent_searches', JSON.stringify(updated));
      return updated; // Return the updated list
    } catch (error) {
      console.error('Error saving recent search:', error);
      throw error; // Re-throw to handle in component
    }
  }

  // Helper method to find the first matching hymn for a search query
  findMatchingHymn(query, hymns) {
    if (!query || !hymns) return null;
    
    const searchTerm = query.toLowerCase();
    
    // Try to find exact matches first
    for (const hymn of hymns) {
      if (hymn.title && hymn.title.toLowerCase().includes(searchTerm)) {
        return hymn;
      }
    }
    
    // Try to find partial matches
    for (const hymn of hymns) {
      if (hymn.title && hymn.title.toLowerCase().startsWith(searchTerm)) {
        return hymn;
      }
    }
    
    // Try to find by number
    for (const hymn of hymns) {
      if (hymn.number && hymn.number.includes(searchTerm)) {
        return hymn;
      }
    }
    
    return null;
  }
}

export default new SearchService();
