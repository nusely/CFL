import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  Dimensions,
  Animated,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useHymn } from '../context/SimpleHymnContext';
import { useAudio } from '../context/EnhancedAudioContext';
import { theme } from '../styles/theme';
import LocalAnalyticsService from '../services/LocalAnalyticsService';

const { width } = Dimensions.get('window');

const SpotifyAudioHymnsScreen = ({ navigation }) => {
  const { hymns } = useHymn();
  const { 
    isPlaying, 
    currentHymn, 
    playHymn, 
    pauseHymn, 
    resumeHymn,
    downloadAudio,
    isAudioDownloaded,
    isDownloading
  } = useAudio();
  
  const [audioHymns, setAudioHymns] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredHymns, setFilteredHymns] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  // Analytics state
  const [mostPlayed, setMostPlayed] = useState([]);
  const [recentPlays, setRecentPlays] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  
  // Animation values
  const fadeAnim = new Animated.Value(0);
  const slideAnim = new Animated.Value(30);

  useEffect(() => {
    // Filter hymns that have audio
    const audioOnly = hymns.filter(hymn => hymn.hasAudio);
    setAudioHymns(audioOnly);
    setFilteredHymns(audioOnly);
    
    // Load analytics data
    loadAnalyticsData();
    
    // Animate in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [hymns]);

  const loadAnalyticsData = async () => {
    try {
      const [mostPlayedData, recentPlaysData, summary] = await Promise.all([
        LocalAnalyticsService.getMostPlayed(10),
        LocalAnalyticsService.getRecentPlays(10),
        LocalAnalyticsService.getAnalyticsSummary()
      ]);
      
      setMostPlayed(mostPlayedData);
      setRecentPlays(recentPlaysData);
      setAnalyticsSummary(summary);
    } catch (error) {
      console.error('Failed to load analytics data:', error);
    }
  };

  useEffect(() => {
    let filtered = audioHymns;
    
    // Apply category filter
    if (selectedCategory === 'most-played') {
      // Show most played hymns
      const mostPlayedIds = mostPlayed.map(item => item.hymnId);
      filtered = filtered.filter(hymn => mostPlayedIds.includes(hymn.id));
    } else if (selectedCategory === 'recent') {
      // Show recently played hymns
      filtered = filtered.filter(hymn => recentPlays.includes(hymn.id));
    } else if (selectedCategory !== 'all') {
      // Filter by collection
      filtered = filtered.filter(hymn => hymn.collection === selectedCategory);
    }
    
    // Apply search filter
    if (searchQuery.trim() !== '') {
      filtered = filtered.filter(hymn =>
        hymn.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        hymn.author.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredHymns(filtered);
  }, [searchQuery, audioHymns, selectedCategory, mostPlayed, recentPlays]);

  const handlePlayAudio = async (hymn) => {
    try {
      if (isPlaying && currentHymn?.id === hymn.id) {
        await pauseHymn();
      } else if (currentHymn?.id === hymn.id) {
        await resumeHymn();
      } else {
        await playHymn(hymn);
        // Refresh analytics data after playing
        setTimeout(() => {
          loadAnalyticsData();
        }, 1000);
      }
    } catch (error) {
      Alert.alert('Playback Error', 'Failed to play audio');
    }
  };

  const handleDownload = async (hymn) => {
    try {
      if (isAudioDownloaded(hymn.id)) {
        Alert.alert('Already Downloaded', 'This hymn is already available offline');
      } else {
        await downloadAudio(hymn);
        Alert.alert('Download Complete', 'Hymn downloaded for offline use');
      }
    } catch (error) {
      Alert.alert('Download Error', 'Failed to download hymn');
    }
  };

  const getPlayIcon = (hymn) => {
    if (isPlaying && currentHymn?.id === hymn.id) {
      return 'pause-circle-filled';
    }
    return 'play-circle-filled';
  };

  const getCategoryGradient = (category) => {
    switch (category) {
      case 'all':
        return ['#FF6B6B', '#E53935']; // Coral red
      case 'most-played':
        return ['#4CAF50', '#2E7D32']; // Green
      case 'recent':
        return ['#FF9800', '#F57C00']; // Orange
      case 'LIS':
        return ['#9C27B0', '#7B1FA2']; // Purple
      case 'TAB':
        return ['#2196F3', '#1976D2']; // Blue
      default:
        return ['#FF6B6B', '#E53935']; // Coral red
    }
  };

  const renderCategoryCard = ({ category, title, subtitle, icon, count }) => (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => setSelectedCategory(category)}
    >
      <LinearGradient
        colors={getCategoryGradient(category)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.categoryGradient}
      >
        <View style={styles.categoryContent}>
          <MaterialIcons name={icon} size={24} color="#FFFFFF" />
          <Text style={styles.categoryTitle}>{title}</Text>
          <Text style={styles.categorySubtitle}>{subtitle}</Text>
          <Text style={styles.categoryCount}>{count} hymns</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const renderHymnItem = ({ item, index }) => (
    <Animated.View
      style={[
        styles.hymnItem,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.hymnRow}
        onPress={() => handlePlayAudio(item)}
      >
        <View style={styles.hymnInfo}>
          <Text style={styles.hymnNumber}>#{item.number}</Text>
          <View style={styles.hymnDetails}>
            <Text style={styles.hymnTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.hymnAuthor} numberOfLines={1}>
              {item.author}
            </Text>
          </View>
        </View>
        
        <View style={styles.hymnActions}>
          <TouchableOpacity
            style={styles.playButton}
            onPress={() => handlePlayAudio(item)}
          >
            <MaterialIcons
              name={getPlayIcon(item)}
              size={24}
              color={theme.colors.primary}
            />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.downloadButton}
            onPress={() => handleDownload(item)}
          >
            <MaterialIcons
              name={isAudioDownloaded(item.id) ? 'cloud-done' : 'cloud-download'}
              size={20}
              color={isAudioDownloaded(item.id) ? '#4CAF50' : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <LinearGradient
        colors={['#FF6B6B', '#E53935']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Audio Hymns</Text>
          <Text style={styles.headerSubtitle}>
            {filteredHymns.length} hymns with audio
          </Text>
        </View>
        
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color="rgba(255, 255, 255, 0.7)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search audio hymns..."
              placeholderTextColor="rgba(255, 255, 255, 0.7)"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>
      </LinearGradient>
    </View>
  );

  const renderCategorySection = () => {
    const categories = [
      {
        category: 'all',
        title: 'All Hymns',
        subtitle: 'Complete collection',
        icon: 'library-music',
        count: audioHymns.length,
        gradient: ['#FF6B6B', '#E53935']
      },
      {
        category: 'most-played',
        title: 'Most Played',
        subtitle: mostPlayed.length > 0 ? `${mostPlayed[0]?.count || 0} plays` : 'No plays yet',
        icon: 'trending-up',
        count: mostPlayed.length,
        gradient: ['#4CAF50', '#2E7D32']
      },
      {
        category: 'recent',
        title: 'Recently Played',
        subtitle: recentPlays.length > 0 ? 'Continue listening' : 'No recent plays',
        icon: 'history',
        count: recentPlays.length,
        gradient: ['#FF9800', '#F57C00']
      },
      {
        category: 'LIS',
        title: 'LIS Hymns',
        subtitle: 'Living in Spirit',
        icon: 'favorite',
        count: audioHymns.filter(h => h.collection === 'LIS').length,
        gradient: ['#9C27B0', '#7B1FA2']
      },
      {
        category: 'TAB',
        title: 'TAB Hymns',
        subtitle: 'Traditional & Biblical',
        icon: 'book',
        count: audioHymns.filter(h => h.collection === 'TAB').length,
        gradient: ['#2196F3', '#1976D2']
      }
    ];

    return (
      <View style={styles.categorySection}>
        <Text style={styles.sectionTitle}>Browse by Collection</Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {categories.map((cat) => (
            <View key={cat.category} style={styles.categoryWrapper}>
              {renderCategoryCard(cat)}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="music-off" size={60} color={theme.colors.textSecondary} />
      <Text style={styles.emptyTitle}>No Audio Hymns Found</Text>
      <Text style={styles.emptySubtitle}>
        Try searching with different keywords or select a different collection
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor="#FF6B6B" barStyle="light-content" translucent={false} />
      
      {renderHeader()}
      
      <ScrollView style={styles.content}>
        {renderCategorySection()}
        
        <View style={styles.hymnsSection}>
          <Text style={styles.sectionTitle}>
            {selectedCategory === 'all' ? 'All Audio Hymns' : 
             selectedCategory === 'most-played' ? 'Most Played Hymns' :
             selectedCategory === 'recent' ? 'Recently Played' :
             `${selectedCategory} Hymns`}
          </Text>
          
          <FlatList
            data={filteredHymns}
            renderItem={renderHymnItem}
            keyExtractor={(item) => item.id.toString()}
            ListEmptyComponent={renderEmptyState}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingTop: 50,
  },
  headerGradient: {
    paddingBottom: 20,
  },
  headerContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#FFFFFF',
    marginLeft: 8,
  },
  content: {
    flex: 1,
  },
  categorySection: {
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  categoryScroll: {
    paddingHorizontal: 20,
  },
  categoryWrapper: {
    marginRight: 12,
  },
  categoryCard: {
    width: 140,
    height: 100,
    borderRadius: 12,
    overflow: 'hidden',
  },
  categoryGradient: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  categoryContent: {
    alignItems: 'center',
  },
  categoryTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 4,
    textAlign: 'center',
  },
  categorySubtitle: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
    textAlign: 'center',
  },
  categoryCount: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
    fontWeight: '600',
  },
  hymnsSection: {
    paddingBottom: 20,
  },
  hymnItem: {
    marginHorizontal: 20,
    marginBottom: 8,
  },
  hymnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.cardBackground,
    borderRadius: 8,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  hymnInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  hymnNumber: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginRight: 12,
    minWidth: 30,
  },
  hymnDetails: {
    flex: 1,
  },
  hymnTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 2,
  },
  hymnAuthor: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  hymnActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playButton: {
    padding: 8,
    marginRight: 8,
  },
  downloadButton: {
    padding: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default SpotifyAudioHymnsScreen;
