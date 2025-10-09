import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  StatusBar,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useHymns } from '../context/SimpleHymnContext';
import { theme } from '../styles/theme';
import { supabase } from '../config/supabase';
import HymnCard from '../components/HymnCard';
import { HymnListSkeleton } from '../components/SkeletonLoader';
import { EmptyState, ErrorDisplay } from '../components/ErrorBoundary';

const PlaylistDetailScreen = ({ route, navigation }) => {
  const { playlist } = route.params;
  const { user } = useAuth();
  const { hymns, favorites } = useHymns();
  const [playlistHymns, setPlaylistHymns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Load playlist hymns
  const loadPlaylistHymns = useCallback(async () => {
    try {
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('playlist_hymns')
        .select('hymn_id, created_at')
        .eq('playlist_id', playlist.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      // Map hymn IDs to actual hymn data
      const hymnData = data
        .map(item => {
          const hymn = hymns.find(h => h.id === item.hymn_id);
          return hymn ? { ...hymn, addedAt: item.created_at } : null;
        })
        .filter(Boolean);

      setPlaylistHymns(hymnData);
    } catch (err) {
      console.error('❌ Error loading playlist hymns:', err);
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [playlist.id, hymns]);

  useEffect(() => {
    loadPlaylistHymns();
  }, [loadPlaylistHymns]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadPlaylistHymns();
  };

  const handleRemoveHymn = (hymnId, hymnTitle) => {
    Alert.alert(
      'Remove Hymn',
      `Remove "${hymnTitle}" from this playlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('playlist_hymns')
                .delete()
                .eq('playlist_id', playlist.id)
                .eq('hymn_id', hymnId);

              if (error) throw error;

              setPlaylistHymns(playlistHymns.filter(h => h.id !== hymnId));
              Alert.alert('Success', 'Hymn removed from playlist');
            } catch (err) {
              console.error('❌ Error removing hymn:', err);
              Alert.alert('Error', 'Failed to remove hymn');
            }
          },
        },
      ]
    );
  };

  const handleSharePlaylist = async () => {
    try {
      const hymnList = playlistHymns
        .map((hymn, index) => `${index + 1}. ${hymn.title}`)
        .join('\n');

      const message = `${playlist.name}\n\n${hymnList}\n\nShared from CFL Hymnal`;

      await Share.share({
        message,
        title: playlist.name,
      });
    } catch (err) {
      console.error('❌ Error sharing playlist:', err);
    }
  };

  const renderHymn = ({ item }) => (
    <View style={styles.hymnContainer}>
      <HymnCard
        hymn={item}
        onPress={() => navigation.navigate('HymnDetail', { hymn: item })}
        isFavorite={favorites.includes(item.id)}
      />
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => handleRemoveHymn(item.id, item.title)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <MaterialIcons name="remove-circle-outline" size={24} color={theme.colors.error} />
      </TouchableOpacity>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialIcons name="arrow-back" size={24} color={theme.colors.white} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleSharePlaylist}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialIcons name="share" size={24} color={theme.colors.white} />
        </TouchableOpacity>
      </View>
      <View style={styles.playlistIcon}>
        <MaterialIcons name="queue-music" size={48} color={theme.colors.white} />
      </View>
      <Text style={styles.playlistName}>{playlist.name}</Text>
      {playlist.description && (
        <Text style={styles.playlistDescription}>{playlist.description}</Text>
      )}
      <View style={styles.playlistStats}>
        <View style={styles.stat}>
          <MaterialIcons name="music-note" size={20} color={theme.colors.white} />
          <Text style={styles.statText}>
            {playlistHymns.length} {playlistHymns.length === 1 ? 'hymn' : 'hymns'}
          </Text>
        </View>
        <View style={styles.stat}>
          <MaterialIcons name="event" size={20} color={theme.colors.white} />
          <Text style={styles.statText}>
            {new Date(playlist.created_at).toLocaleDateString()}
          </Text>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
        {renderHeader()}
        <HymnListSkeleton count={4} />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
        {renderHeader()}
        <ErrorDisplay
          error={error}
          title="Failed to load playlist"
          message="There was an error loading this playlist"
          onRetry={loadPlaylistHymns}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      
      <FlatList
        data={playlistHymns}
        renderItem={renderHymn}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            icon="queue-music"
            title="No Hymns in Playlist"
            message="Add hymns to this playlist from the hymn detail page"
            actionText="Browse Hymns"
            onAction={() => navigation.navigate('Home')}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    backgroundColor: theme.colors.primary,
    padding: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  shareButton: {
    padding: 8,
  },
  playlistIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    alignSelf: 'center',
  },
  playlistName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.white,
    textAlign: 'center',
    marginBottom: 8,
  },
  playlistDescription: {
    fontSize: 14,
    color: theme.colors.white,
    opacity: 0.9,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  playlistStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 14,
    color: theme.colors.white,
    opacity: 0.9,
  },
  listContent: {
    flexGrow: 1,
  },
  hymnContainer: {
    position: 'relative',
  },
  removeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    padding: 4,
  },
});

export default PlaylistDetailScreen;


