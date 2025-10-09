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
import { useHymns } from '../context/SimpleHymnContext';
import { useAudio } from '../context/EnhancedAudioContext';
import { useAuth } from '../context/AuthContext';
import { theme } from '../styles/theme';
import LocalAnalyticsService from '../services/LocalAnalyticsService';
import { supabase } from '../config/supabase';
import AddToPlaylistModal from '../components/AddToPlaylistModal';

const { width } = Dimensions.get('window');

const SpotifyAudioHymnsScreen = ({ navigation, route }) => {
  const { hymns } = useHymns();
  const { user } = useAuth();
  const { 
    isPlaying, 
    currentHymn, 
    playHymn, 
    pauseHymn, 
    resumeHymn,
    downloadAudio,
    isAudioDownloaded,
    isDownloading,
    playbackPosition,
    playbackDuration,
    isMuted,
    toggleMute
  } = useAudio();
  
  const [audioHymns, setAudioHymns] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredHymns, setFilteredHymns] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeTab, setActiveTab] = useState('recent'); // 'recent', 'analytics', 'playlists', 'downloaded'
  const [downloadedHymns, setDownloadedHymns] = useState([]);
  
  // Analytics state
  const [mostPlayed, setMostPlayed] = useState([]);
  const [recentPlays, setRecentPlays] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  
  // Playlists state
  const [playlists, setPlaylists] = useState([]);
  const [loadingPlaylists, setLoadingPlaylists] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [selectedHymnForPlaylist, setSelectedHymnForPlaylist] = useState(null);
  
  // Animation values
  const fadeAnim = new Animated.Value(0);
  const slideAnim = new Animated.Value(30);

  // Handle initial tab from navigation params
  useEffect(() => {
    if (route?.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route?.params?.initialTab]);

  // Load downloaded hymns
  useEffect(() => {
    if (activeTab === 'downloaded') {
      loadDownloadedHymns();
    }
  }, [activeTab, audioHymns]);

  const loadDownloadedHymns = () => {
    const downloaded = audioHymns.filter(hymn => isAudioDownloaded(hymn.id));
    setDownloadedHymns(downloaded);
    console.log('📥 Downloaded hymns:', downloaded.length);
  };

  useEffect(() => {
    // Enhanced logging to debug audio hymns
    console.log('🎵 SpotifyAudioHymnsScreen - Starting audio filtering');
    console.log('📊 Total hymns received:', hymns.length);
    
    // Log first few hymns to check their structure
    if (hymns.length > 0) {
      console.log('📝 Sample hymns (first 3):', hymns.slice(0, 3).map(h => ({
        id: h.id,
        number: h.number,
        title: h.title,
        collection: h.collection,
        hasAudio: h.hasAudio,
        has_audio: h.has_audio,
        audioFile: h.audioFile,
        audio_file: h.audio_file,
        audioUrl: h.audioUrl,
        audio_url: h.audio_url
      })));
    }
    
    // Filter hymns that have audio - check ALL possible fields
    const audioOnly = hymns.filter(hymn => {
      // Normalize field names
      const hasAudioFlag = hymn.hasAudio === true || hymn.has_audio === true;
      const hasAudioFile = !!(hymn.audioFile || hymn.audio_file);
      const hasAudioUrl = !!(hymn.audioUrl || hymn.audio_url);
      
      const hasAnyAudio = hasAudioFlag || hasAudioFile || hasAudioUrl;
      
      // Log EVERY hymn check for debugging
      if (hymn.id <= 50) { // Log first 50 hymns to see what's happening
        console.log(`🔍 Hymn ${hymn.id} "${hymn.title}":`, {
          hasAudioFlag,
          hasAudioFile,
          hasAudioUrl,
          hasAnyAudio,
          rawData: {
            hasAudio: hymn.hasAudio,
            has_audio: hymn.has_audio,
            audioFile: hymn.audioFile,
            audio_file: hymn.audio_file,
            audioUrl: hymn.audioUrl,
            audio_url: hymn.audio_url
          }
        });
      }
      
      return hasAnyAudio;
    });
    
    console.log('🎵 Audio hymns found:', audioOnly.length);
    
    // Sort by most recent (by created_at or updated_at, fallback to id)
    const recentAudioHymns = audioOnly.sort((a, b) => {
      // Try to sort by updated_at first, then created_at, then by id
      const dateA = new Date(a.updated_at || a.created_at || a.id);
      const dateB = new Date(b.updated_at || b.created_at || b.id);
      return dateB - dateA; // Most recent first
    });
    
    // Limit to most recent 50 audio hymns to avoid long lists
    const limitedAudioHymns = recentAudioHymns.slice(0, 50);
    
    console.log('🎵 SpotifyAudioHymnsScreen - Recent Audio filtering:', {
      totalHymns: hymns.length,
      allAudioHymns: audioOnly.length,
      recentAudioHymns: limitedAudioHymns.length,
      sampleHymn: limitedAudioHymns[0] ? {
        id: limitedAudioHymns[0].id,
        title: limitedAudioHymns[0].title,
        hasAudio: limitedAudioHymns[0].hasAudio,
        has_audio: limitedAudioHymns[0].has_audio,
        audioFile: limitedAudioHymns[0].audioFile,
        audio_file: limitedAudioHymns[0].audio_file,
        audioUrl: limitedAudioHymns[0].audioUrl,
        audio_url: limitedAudioHymns[0].audio_url,
        updated_at: limitedAudioHymns[0].updated_at,
        created_at: limitedAudioHymns[0].created_at
      } : null
    });
    
    console.log('✅ Setting audioHymns state:', limitedAudioHymns.length);
    console.log('✅ audioHymns data:', limitedAudioHymns.map(h => ({ id: h.id, title: h.title })));
    setAudioHymns(limitedAudioHymns);
    setFilteredHymns(limitedAudioHymns);
    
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

  const loadPlaylists = async () => {
    if (!user) {
      setPlaylists([]);
      return;
    }

    try {
      setLoadingPlaylists(true);
      const { data, error } = await supabase
        .from('playlists')
        .select(`
          *,
          playlist_hymns(count)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedPlaylists = data.map(playlist => ({
        ...playlist,
        hymnCount: playlist.playlist_hymns?.[0]?.count || 0,
      }));

      setPlaylists(formattedPlaylists);
    } catch (error) {
      console.error('❌ Error loading playlists:', error);
      Alert.alert('Error', 'Failed to load playlists');
    } finally {
      setLoadingPlaylists(false);
    }
  };

  // Load playlists when tab changes to playlists
  useEffect(() => {
    if (activeTab === 'playlists') {
      loadPlaylists();
    }
  }, [activeTab, user]);

  useEffect(() => {
    let filtered = audioHymns;
    
    // Apply category filter
    if (selectedCategory === 'all') {
      // Show all audio hymns sorted by collection and number
      filtered = [...audioHymns].sort((a, b) => {
        // First sort by collection
        if (a.collection !== b.collection) {
          return a.collection.localeCompare(b.collection);
        }
        // Then sort by number within collection
        return parseInt(a.number) - parseInt(b.number);
      });
    } else if (selectedCategory === 'most-played') {
      // Show most played hymns - if no analytics data, show all sorted by collection
      if (mostPlayed.length > 0) {
        const mostPlayedIds = mostPlayed.map(item => item.hymnId);
        filtered = filtered.filter(hymn => mostPlayedIds.includes(hymn.id));
      } else {
        // No analytics yet, show all hymns
        filtered = [...audioHymns].sort((a, b) => {
          if (a.collection !== b.collection) {
            return a.collection.localeCompare(b.collection);
          }
          return parseInt(a.number) - parseInt(b.number);
        });
      }
    } else if (selectedCategory === 'recent') {
      // Show recently played hymns - if no recent plays, show all
      if (recentPlays.length > 0) {
        const recentIds = recentPlays.map(item => item.hymnId || item.id || item);
        filtered = filtered.filter(hymn => recentIds.includes(hymn.id));
      } else {
        // No recent plays yet, show all hymns
        filtered = [...audioHymns].sort((a, b) => {
          if (a.collection !== b.collection) {
            return a.collection.localeCompare(b.collection);
          }
          return parseInt(a.number) - parseInt(b.number);
        });
      }
    }
    
    // Apply search filter
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase().trim();
      console.log('🔍 Searching for:', query);
      console.log('🔍 Searching in hymns:', filtered.length);
      
      filtered = filtered.filter(hymn => {
        // Search in multiple fields
        const titleMatch = hymn.title?.toLowerCase().includes(query) || false;
        const authorMatch = hymn.author?.toLowerCase().includes(query) || false;
        const composerMatch = hymn.composer?.toLowerCase().includes(query) || false;
        const numberMatch = hymn.number?.toString().includes(query) || false;
        const collectionMatch = hymn.collection?.toLowerCase().includes(query) || false;
        const themesMatch = Array.isArray(hymn.themes) ? 
          hymn.themes.some(theme => theme.toLowerCase().includes(query)) : false;
        
        const matches = titleMatch || authorMatch || composerMatch || numberMatch || collectionMatch || themesMatch;
        
        // Log first match to help debug
        if (matches && filtered.indexOf(hymn) === 0) {
          console.log('✅ First match found:', {
            title: hymn.title,
            titleMatch,
            authorMatch,
            composerMatch,
            numberMatch,
            collectionMatch
          });
        }
        
        return matches;
      });
      
      console.log('🔍 Search results:', filtered.length);
    }
    
    console.log('🎵 Final filtering results:', {
      searchQuery: searchQuery || 'none',
      selectedCategory,
      totalAudioHymns: audioHymns.length,
      filteredCount: filtered.length,
      sampleFiltered: filtered.slice(0, 3).map(h => ({ id: h.id, title: h.title, collection: h.collection, number: h.number }))
    });
    
    setFilteredHymns(filtered);
  }, [searchQuery, audioHymns, selectedCategory, mostPlayed, recentPlays]);

  // Format time in mm:ss
  const formatTime = (millis) => {
    if (!millis || isNaN(millis)) return '0:00';
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Calculate progress percentage
  const getProgress = () => {
    if (!playbackDuration || playbackDuration === 0) return 0;
    return (playbackPosition / playbackDuration) * 100;
  };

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
      console.error('Playback error:', error);
      Alert.alert('Playback Error', 'Failed to play audio. Please try again.');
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

  const renderCategoryCard = ({ category, title, subtitle, icon, count }) => {
    const isSelected = selectedCategory === category;
    
    return (
      <TouchableOpacity
        style={[
          styles.categoryCard,
          isSelected && styles.selectedCategoryCard
        ]}
        onPress={() => {
          console.log('🎵 Category selected:', category);
          setSelectedCategory(category);
        }}
      >
        <LinearGradient
          colors={isSelected ? ['#1DB954', '#1ed760'] : getCategoryGradient(category)}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.categoryGradient}
        >
          <View style={styles.categoryContent}>
            <MaterialIcons name={icon} size={24} color="#FFFFFF" />
            <Text style={styles.categoryTitle}>{title}</Text>
            <Text style={styles.categorySubtitle}>{subtitle}</Text>
            <Text style={styles.categoryCount}>{count} hymns</Text>
            {isSelected && (
              <MaterialIcons name="check-circle" size={16} color="#FFFFFF" style={styles.selectedIcon} />
            )}
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const renderHymnItem = ({ item, index }) => {
    console.log('🎵 Rendering hymn item:', { id: item.id, title: item.title, index });
    const isCurrentlyPlaying = isPlaying && currentHymn?.id === item.id;
    const progress = isCurrentlyPlaying ? getProgress() : 0;
    
    return (
      <Animated.View
        key={item.id}
        style={[
          styles.hymnItem,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.hymnRow,
            isCurrentlyPlaying && styles.playingRow,
          ]}
          onPress={() => navigation.navigate('HymnDetail', { hymn: item })}
        >
          {/* Album Art Placeholder */}
          <View style={[
            styles.albumArt,
            isCurrentlyPlaying && styles.playingAlbumArt
          ]}>
            <MaterialIcons 
              name={isCurrentlyPlaying && isPlaying ? 'graphic-eq' : 'music-note'}
              size={24} 
              color={isCurrentlyPlaying ? '#1DB954' : '#B3B3B3'} 
            />
          </View>
          
          {/* Hymn Info */}
          <View style={styles.hymnInfo}>
            <Text style={[
              styles.hymnTitle,
              isCurrentlyPlaying && styles.playingTitle
            ]} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.hymnMetaRow}>
              <Text style={styles.hymnDetails} numberOfLines={1}>
                {item.collection} #{item.number}
              </Text>
              {item.author && (
                <>
                  <Text style={styles.dotSeparator}> • </Text>
                  <Text style={styles.hymnAuthor} numberOfLines={1}>
                    {item.author}
                  </Text>
                </>
              )}
            </View>
            
            {/* Progress bar for currently playing hymn */}
            {isCurrentlyPlaying && playbackDuration > 0 && (
              <View style={styles.inlineProgressContainer}>
                <View style={styles.inlineProgressBar}>
                  <View style={[styles.inlineProgressFill, { width: `${progress}%` }]} />
                </View>
                <Text style={styles.inlineTimeText}>
                  {formatTime(playbackPosition)} / {formatTime(playbackDuration)}
                </Text>
              </View>
            )}
          </View>
          
          {/* Action Buttons */}
          <View style={styles.hymnActions}>
            {/* Add to Playlist Button */}
            {user && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={(e) => {
                  e.stopPropagation();
                  setSelectedHymnForPlaylist(item);
                  setShowPlaylistModal(true);
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <MaterialIcons
                  name="playlist-add"
                  size={28}
                  color="#B3B3B3"
                />
              </TouchableOpacity>
            )}
            
            {/* Play/Pause Button */}
            <TouchableOpacity
              style={styles.actionButton}
              onPress={(e) => {
                e.stopPropagation();
                handlePlayAudio(item);
              }}
            >
              <MaterialIcons
                name={isCurrentlyPlaying ? 'pause-circle-filled' : 'play-circle-filled'}
                size={40}
                color={isCurrentlyPlaying ? '#1DB954' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerContent}>
        <View style={styles.headerTitleRow}>
          <View>
            <Text style={styles.headerTitle}>Audio Hymns</Text>
            <Text style={styles.headerSubtitle}>
              {activeTab === 'playlists' 
                ? `${playlists.length} playlists`
                : activeTab === 'downloaded'
                ? `${downloadedHymns.length} downloaded`
                : `${filteredHymns.length} hymns`}
            </Text>
          </View>
          
          {/* Mute/Unmute Toggle */}
          <TouchableOpacity
            style={styles.muteButton}
            onPress={toggleMute}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialIcons 
              name={isMuted ? 'volume-off' : 'volume-up'} 
              size={28} 
              color={isMuted ? '#B3B3B3' : '#1DB954'} 
            />
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'recent' && styles.activeTab]}
          onPress={() => setActiveTab('recent')}
        >
          <MaterialIcons 
            name="music-note" 
            size={20} 
            color={activeTab === 'recent' ? theme.colors.white : theme.colors.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'recent' && styles.activeTabText]}>
            Hymns
          </Text>
        </TouchableOpacity>
        
        {user && (
          <TouchableOpacity
            style={[styles.tab, activeTab === 'playlists' && styles.activeTab]}
            onPress={() => setActiveTab('playlists')}
          >
            <MaterialIcons 
              name="queue-music" 
              size={20} 
              color={activeTab === 'playlists' ? theme.colors.white : theme.colors.textSecondary} 
            />
            <Text style={[styles.tabText, activeTab === 'playlists' && styles.activeTabText]}>
              Playlists
            </Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'downloaded' && styles.activeTab]}
          onPress={() => setActiveTab('downloaded')}
        >
          <MaterialIcons 
            name="download" 
            size={20} 
            color={activeTab === 'downloaded' ? theme.colors.white : theme.colors.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'downloaded' && styles.activeTabText]}>
            Downloaded
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Clean Search Bar - Only show for hymns tab */}
      {activeTab === 'recent' && (
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color={theme.colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search hymns..."
              placeholderTextColor={theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>
      )}
    </View>
  );

  const renderDownloaded = () => {
    if (downloadedHymns.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <MaterialIcons name="download" size={64} color={theme.colors.textSecondary} />
          <Text style={styles.emptyTitle}>No Downloaded Hymns</Text>
          <Text style={styles.emptyText}>
            Download audio hymns to listen offline. Look for the download icon when viewing hymn details.
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={downloadedHymns}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item, index }) => renderHymnItem(item, index)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={() => (
          <View style={styles.downloadedHeader}>
            <Text style={styles.sectionTitle}>Downloaded Hymns</Text>
            <Text style={styles.sectionSubtitle}>
              {downloadedHymns.length} {downloadedHymns.length === 1 ? 'hymn' : 'hymns'} available offline
            </Text>
          </View>
        )}
      />
    );
  };

  const renderPlaylists = () => {
    if (loadingPlaylists) {
      return (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading playlists...</Text>
        </View>
      );
    }

    if (playlists.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <MaterialIcons name="queue-music" size={64} color={theme.colors.textSecondary} />
          <Text style={styles.emptyTitle}>No Playlists Yet</Text>
          <Text style={styles.emptyText}>
            Create playlists from hymn details to organize your favorites
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.playlistsContainer}>
        <View style={styles.playlistsHeader}>
          <Text style={styles.sectionTitle}>My Playlists</Text>
          <Text style={styles.sectionSubtitle}>
            {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
          </Text>
        </View>
        {playlists.map((playlist) => (
          <TouchableOpacity
            key={playlist.id}
            style={styles.playlistCard}
            onPress={() => navigation.navigate('PlaylistDetail', { playlist })}
            activeOpacity={0.7}
          >
            <View style={styles.playlistIconContainer}>
              <MaterialIcons name="queue-music" size={32} color={theme.colors.primary} />
            </View>
            <View style={styles.playlistInfo}>
              <Text style={styles.playlistName}>{playlist.name}</Text>
              {playlist.description && (
                <Text style={styles.playlistDescription} numberOfLines={2}>
                  {playlist.description}
                </Text>
              )}
              <View style={styles.playlistMeta}>
                <MaterialIcons name="music-note" size={14} color={theme.colors.textSecondary} />
                <Text style={styles.playlistCount}>
                  {playlist.hymnCount} {playlist.hymnCount === 1 ? 'hymn' : 'hymns'}
                </Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderCategorySection = () => {
    const categories = [
      {
        category: 'all',
        title: 'All Audio Hymns',
        subtitle: `${audioHymns.length} hymns`,
        icon: 'library-music',
        count: audioHymns.length,
        gradient: ['#1DB954', '#1ed760']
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
      <Text style={styles.emptyTitle}>
        {audioHymns.length === 0 ? 'No Audio Hymns Available' : 'No Audio Hymns Found'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {audioHymns.length === 0 
          ? `Found ${hymns.length} total hymns, but none have audio files yet. Audio hymns will appear here when available.`
          : 'Try searching with different keywords or select a different category'
        }
      </Text>
      {audioHymns.length === 0 && (
        <Text style={styles.debugInfo}>
          Debug: Total hymns: {hymns.length} | Audio hymns: {audioHymns.length}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor="#FF6B6B" barStyle="light-content" translucent={false} />
      
      {renderHeader()}
      
      <ScrollView style={styles.content}>
        {activeTab === 'downloaded' ? (
          renderDownloaded()
        ) : activeTab === 'playlists' ? (
          renderPlaylists()
        ) : (
          <>
            {renderCategorySection()}
            
            <View style={styles.hymnsSection}>
              <Text style={styles.sectionTitle}>
                {selectedCategory === 'all' ? 'All Audio Hymns' : 
                 selectedCategory === 'most-played' ? 'Most Played' :
                 selectedCategory === 'recent' ? 'Recently Played' :
                 'Audio Hymns'}
              </Text>
              
              {/* Debug: Log what FlatList will receive */}
              {console.log('📋 FlatList data:', {
                dataLength: filteredHymns.length,
                data: filteredHymns.map(h => ({ id: h.id, title: h.title }))
              })}
              
              {filteredHymns.length > 0 ? (
                filteredHymns.map((item, index) => renderHymnItem({ item, index }))
              ) : (
                renderEmptyState()
              )}
            </View>
          </>
        )}
      </ScrollView>

      {/* Add to Playlist Modal */}
      <AddToPlaylistModal
        visible={showPlaylistModal}
        onClose={() => {
          setShowPlaylistModal(false);
          setSelectedHymnForPlaylist(null);
        }}
        hymn={selectedHymnForPlaylist}
        userId={user?.id}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212', // Dark background like Spotify
  },
  header: {
    backgroundColor: '#121212',
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerContent: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#B3B3B3',
  },
  muteButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchContainer: {
    paddingHorizontal: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    marginLeft: 12,
  },
  content: {
    flex: 1,
    backgroundColor: '#121212',
    paddingBottom: 120, // Increased padding for persistent audio player
  },
  categorySection: {
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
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
  selectedCategoryCard: {
    borderWidth: 2,
    borderColor: '#1DB954',
    shadowColor: '#1DB954',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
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
  selectedIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  hymnsSection: {
    paddingBottom: 140, // Increased padding for persistent audio player
    minHeight: 200, // Ensure section has minimum height
  },
  hymnItem: {
    marginHorizontal: 20,
    marginBottom: 4,
  },
  hymnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)', // Subtle light background
    borderRadius: 8,
    padding: 14,
    minHeight: 72,
    marginBottom: 8,
  },
  playingRow: {
    backgroundColor: 'rgba(29, 185, 84, 0.15)', // Brighter green background when playing
    borderWidth: 1,
    borderColor: 'rgba(29, 185, 84, 0.3)',
  },
  albumArt: {
    width: 52,
    height: 52,
    borderRadius: 6,
    backgroundColor: 'rgba(29, 185, 84, 0.2)', // Green tint for album art
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  playingAlbumArt: {
    backgroundColor: 'rgba(29, 185, 84, 0.2)',
  },
  hymnInfo: {
    flex: 1,
    marginRight: 8,
  },
  hymnMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  dotSeparator: {
    fontSize: 12,
    color: '#B3B3B3',
    marginHorizontal: 4,
  },
  hymnTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 5,
    letterSpacing: 0.2,
  },
  playingTitle: {
    color: '#1ED760', // Brighter Spotify green
    fontWeight: '800',
  },
  hymnDetails: {
    fontSize: 14,
    color: '#D3D3D3', // Lighter gray for better readability
    fontWeight: '500',
  },
  hymnAuthor: {
    fontSize: 13,
    color: '#D3D3D3', // Lighter gray
    marginTop: 2,
  },
  hymnActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#B3B3B3',
    textAlign: 'center',
    lineHeight: 24,
  },
  // Tabs
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    gap: 6,
  },
  activeTab: {
    backgroundColor: theme.colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  activeTabText: {
    color: theme.colors.white,
  },
  // Playlists
  playlistsContainer: {
    padding: 16,
  },
  playlistsHeader: {
    marginBottom: 16,
  },
  downloadedHeader: {
    marginBottom: 16,
    paddingTop: 8,
  },
  playlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  playlistIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playlistInfo: {
    flex: 1,
    marginLeft: 16,
  },
  playlistName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  playlistDescription: {
    fontSize: 14,
    color: '#B3B3B3',
    marginBottom: 6,
    lineHeight: 18,
  },
  playlistMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  playlistCount: {
    fontSize: 12,
    color: '#B3B3B3',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#B3B3B3',
    marginTop: 12,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#B3B3B3',
    textAlign: 'center',
    lineHeight: 20,
  },
  analyticsContainer: {
    padding: 40,
    alignItems: 'center',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#B3B3B3',
    textAlign: 'center',
    marginTop: 8,
  },
  debugInfo: {
    fontSize: 12,
    color: '#B3B3B3',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  // Inline Progress Styles
  inlineProgressContainer: {
    marginTop: 6,
  },
  inlineProgressBar: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)', // Lighter background
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 6,
  },
  inlineProgressFill: {
    height: '100%',
    backgroundColor: '#1DB954',
    borderRadius: 2,
  },
  inlineTimeText: {
    fontSize: 11,
    color: '#B3B3B3',
    fontVariant: ['tabular-nums'],
  },
});

export default SpotifyAudioHymnsScreen;
