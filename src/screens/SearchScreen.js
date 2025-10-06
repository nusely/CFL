import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Alert,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Audio } from 'expo-audio';
import { useHymn } from '../context/SimpleHymnContext';
import { theme } from '../styles/theme';
import HymnCard from '../components/HymnCard';
import SearchHymnCard from '../components/SearchHymnCard';
import AdvancedSearchFilters from '../components/AdvancedSearchFilters';
import SearchService from '../services/SearchService';

const SearchScreen = ({ navigation }) => {
  const { hymns } = useHymn();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recording, setRecording] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState(SearchService.defaultFilters);
  const [searchStats, setSearchStats] = useState(null);
  const [recentSearches, setRecentSearches] = useState([]);

  // Memoize search results for performance
  const memoizedSearchResults = useMemo(() => {
    return searchResults;
  }, [searchResults]);

  // Load recent searches on component mount
  useEffect(() => {
    const loadRecentSearches = async () => {
      const recent = await SearchService.getRecentSearches();
      setRecentSearches(recent);
    };
    loadRecentSearches();
  }, []);

  // Enhanced search functionality
  const performSearch = (query, currentFilters) => {
    setIsSearching(true);
    
    try {
      const results = SearchService.searchHymns(hymns, query, currentFilters);
      setSearchResults(results);
      
      const stats = SearchService.getSearchStats(hymns, query, currentFilters);
      setSearchStats(stats);
      
      // Save search to recent searches
      if (query && query.trim()) {
        SearchService.saveRecentSearch(query.trim(), hymns).then(() => {
          // Reload recent searches after saving
          SearchService.getRecentSearches().then(recent => {
            setRecentSearches(recent);
          });
        });
      }
    } catch (error) {
      console.error('❌ Search failed:', error);
      Alert.alert('Search Error', 'Failed to perform search. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
    performSearch(searchQuery, newFilters);
  };

  // Debounced search with useCallback for performance
  const debouncedSearch = useCallback(
    (() => {
      let timeoutId;
      return (query, currentFilters) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          performSearch(query, currentFilters);
        }, 300); // 300ms delay
      };
    })(),
    []
  );

  const handleSearchChange = (text) => {
    setSearchQuery(text);
    debouncedSearch(text, filters);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setSearchStats(null);
  };

  const clearFilters = () => {
    const clearedFilters = SearchService.clearFilters();
    setFilters(clearedFilters);
    performSearch(searchQuery, clearedFilters);
  };

  const getThemeColor = (themeName) => {
    switch (themeName.toLowerCase()) {
      case 'trouble':
        return '#7F8C8D'; // Dark gray
      case 'pain':
        return '#8B0000'; // Dark red
      case 'repentance':
        return '#4A4A4A'; // Dark gray
      case 'healing':
        return '#96CEB4'; // Mint green
      case 'atonement':
        return '#FF6B6B'; // Coral red
      case 'forgiveness':
        return '#DDA0DD'; // Plum
      case 'salvation':
        return '#8E24AA'; // Deep purple
      case 'hope':
        return '#4ECDC4'; // Teal
      case 'faith':
        return '#3F51B5'; // Indigo
      case 'guidance':
        return '#607D8B'; // Blue gray
      case 'worship':
        return '#9C27B0'; // Purple
      case 'praise':
        return '#FF5722'; // Deep orange
      case 'thanksgiving':
        return '#FF9800'; // Orange
      case 'love':
        return '#E91E63'; // Pink
      case 'protection':
        return '#45B7D1'; // Sky blue
      case 'deliverance':
        return '#795548'; // Brown
      case 'victory':
        return '#4CAF50'; // Green
      case 'joy':
        return '#FFD700'; // Gold
      default:
        return theme.colors.primary;
    }
  };

  // Initialize search on component mount - show recent searches instead of all hymns
  useEffect(() => {
    // Don't show all hymns by default, only show results when user searches
    setSearchResults([]);
    setSearchStats(null);
  }, []);



  const startListening = async () => {
    try {
      // Request audio permissions
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant microphone permission to use audio recognition.');
        return;
      }

      // Configure audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Start recording
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(recording);
      setIsListening(true);
      
      // Auto-stop after 10 seconds
      setTimeout(async () => {
        if (recording) {
          await stopListening();
        }
      }, 10000);
      
    } catch (error) {
      console.error('Failed to start recording:', error);
      Alert.alert('Error', 'Failed to start audio recording. Please try again.');
    }
  };

  const stopListening = async () => {
    try {
      if (recording) {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        setRecording(null);
        setIsListening(false);
        
        // Process the recorded audio
        await processAudioRecognition(uri);
      }
    } catch (error) {
      console.error('Failed to stop recording:', error);
      Alert.alert('Error', 'Failed to process audio recording.');
    }
  };

  const processAudioRecognition = async (audioUri) => {
    try {
      // Simulate audio processing and hymn recognition
      // In a real implementation, this would send the audio to a recognition service
      Alert.alert(
        'Audio Recognition', 
        'Audio processing complete! This feature will be enhanced with AI-powered hymn recognition in future updates.',
        [
          {
            text: 'OK',
            onPress: () => {
              // For now, just show a sample search result
              const sampleResults = hymns.slice(0, 3);
              setSearchResults(sampleResults);
              setSearchQuery('Audio Recognition Results');
            }
          }
        ]
      );
    } catch (error) {
      console.error('Audio recognition failed:', error);
      Alert.alert('Error', 'Failed to recognize hymn from audio.');
    }
  };

  const renderSearchResult = ({ item }) => (
    <SearchHymnCard
      hymn={item}
      onPress={() => {
        navigation.navigate('HymnDetail', { hymn: item });
      }}
    />
  );

  const renderEmptyState = () => {
    if (searchQuery.trim().length === 0) {
      return (
        <View style={styles.emptyState}>
          <MaterialIcons name="history" size={64} color={theme.colors.textSecondary} />
          <Text style={styles.emptyStateTitle}>Search Hymns</Text>
          <Text style={styles.emptyStateSubtitle}>
            Start typing to search hymns by title, number, author, lyrics, or themes
          </Text>
          
          {recentSearches.length > 0 && (
            <View style={styles.recentSearchesContainer}>
              <Text style={styles.recentSearchesTitle}>Recent Searches</Text>
              {recentSearches.map((search, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.recentSearchItem}
                  onPress={() => {
                    setSearchQuery(search);
                    performSearch(search, filters);
                  }}
                >
                  <MaterialIcons name="history" size={16} color={theme.colors.textSecondary} />
                  <Text style={styles.recentSearchText}>{search}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      );
    }

    if (isSearching) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateTitle}>Searching...</Text>
        </View>
      );
    }

    return (
    <View style={styles.emptyState}>
      <MaterialIcons name="search-off" size={64} color={theme.colors.textSecondary} />
      <Text style={styles.emptyStateTitle}>No Results Found</Text>
      <Text style={styles.emptyStateSubtitle}>
        Try searching with different keywords
      </Text>
    </View>
    );
  };

  const renderSearchHeader = () => (
    <View style={styles.searchHeader}>
      <Text style={styles.searchTitle}>
        {searchQuery.trim().length > 0 ? 'Search Results' : 'Search Hymns'}
      </Text>
      {searchStats && (
        <Text style={styles.searchSubtitle}>
          {searchStats.filteredCount} of {searchStats.totalHymns} hymns
          {searchStats.hasFilters && ' (filtered)'}
        </Text>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialIcons name="search" size={20} color={theme.colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search hymns..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={handleSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          <View style={styles.searchActions}>
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
                <MaterialIcons name="clear" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowFilters(true)}
            >
              <MaterialIcons 
                name="tune" 
                size={20} 
                color={SearchService.hasActiveFilters(filters) ? theme.colors.primary : theme.colors.textSecondary} 
              />
            </TouchableOpacity>
          </View>
        </View>
        {isListening && (
          <View style={styles.listeningIndicator}>
            <Text style={styles.listeningText}>🎵 Listening for hymn...</Text>
          </View>
        )}

      </View>

      {/* Search Results */}
      <FlatList
        data={searchResults}
        renderItem={renderSearchResult}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderSearchHeader}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      {/* Round Listen Button */}
      <TouchableOpacity 
        style={styles.listenButton}
        onPress={() => {
          Alert.alert('Listen', 'Audio recognition will be implemented in the next phase');
        }}
      >
        <View style={styles.listenButtonContent}>
          <MaterialIcons name="mic" size={20} color="#FFFFFF" />
          <Text style={styles.listenButtonText}>Detect Hymn</Text>
        </View>
      </TouchableOpacity>

      {/* Advanced Search Filters Modal */}
      <AdvancedSearchFilters
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        availableThemes={SearchService.getFilterOptions(hymns).themes}
        availableCollections={SearchService.getFilterOptions(hymns).collections}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  searchContainer: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.lightGray,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    marginLeft: 12,
  },
  searchActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearButton: {
    padding: 4,
  },
  filterButton: {
    padding: 4,
    marginLeft: 4,
  },
  listenButton: {
    padding: 8,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.lightGray,
  },
  listenButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  listeningIndicator: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: theme.borderRadius.md,
    marginTop: 8,
    alignItems: 'center',
  },
  listeningText: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: '500',
  },
  listContainer: {
    padding: 16,
    flexGrow: 1,
  },
  searchHeader: {
    marginBottom: 16,
  },
  searchTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  searchSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 32,
  },
  recentSearchesContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: theme.colors.cardBackground,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  recentSearchesTitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  listenButton: {
    position: 'absolute',
    right: 20,
    bottom: '10%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  listenButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  listenButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  recentSearchesContainer: {
    marginTop: 20,
    width: '100%',
  },
  recentSearchesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 12,
  },
  recentSearchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: theme.colors.surface,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  recentSearchText: {
    fontSize: 16,
    color: theme.colors.text,
    marginLeft: 12,
    flex: 1,
  },
});

export default SearchScreen;
