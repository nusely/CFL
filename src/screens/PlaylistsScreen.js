import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useHymns } from '../context/SimpleHymnContext';
import { theme } from '../styles/theme';
import { supabase } from '../config/supabase';
import { HymnListSkeleton } from '../components/SkeletonLoader';
import { EmptyState, ErrorDisplay } from '../components/ErrorBoundary';

const PlaylistsScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { hymns } = useHymns();
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDescription, setNewPlaylistDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Load playlists
  const loadPlaylists = useCallback(async () => {
    if (!user) {
      setPlaylists([]);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('playlists')
        .select(`
          *,
          playlist_hymns(count)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      // Format playlists with hymn count
      const formattedPlaylists = data.map(playlist => ({
        ...playlist,
        hymnCount: playlist.playlist_hymns?.[0]?.count || 0,
      }));

      setPlaylists(formattedPlaylists);
    } catch (err) {
      console.error('❌ Error loading playlists:', err);
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadPlaylists();
  }, [loadPlaylists]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadPlaylists();
  };

  const handleCreatePlaylist = async () => {
    if (!newPlaylistName.trim()) {
      Alert.alert('Error', 'Please enter a playlist name');
      return;
    }

    try {
      setCreating(true);
      const { data, error } = await supabase
        .from('playlists')
        .insert([
          {
            user_id: user.id,
            name: newPlaylistName.trim(),
            description: newPlaylistDescription.trim() || null,
            is_public: false,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      setPlaylists([{ ...data, hymnCount: 0 }, ...playlists]);
      setShowCreateModal(false);
      setNewPlaylistName('');
      setNewPlaylistDescription('');
      Alert.alert('Success', 'Playlist created successfully!');
    } catch (err) {
      console.error('❌ Error creating playlist:', err);
      Alert.alert('Error', 'Failed to create playlist. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePlaylist = (playlistId, playlistName) => {
    Alert.alert(
      'Delete Playlist',
      `Are you sure you want to delete "${playlistName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('playlists')
                .delete()
                .eq('id', playlistId);

              if (error) throw error;

              setPlaylists(playlists.filter(p => p.id !== playlistId));
              Alert.alert('Success', 'Playlist deleted successfully');
            } catch (err) {
              console.error('❌ Error deleting playlist:', err);
              Alert.alert('Error', 'Failed to delete playlist');
            }
          },
        },
      ]
    );
  };

  const renderPlaylistItem = ({ item }) => (
    <TouchableOpacity
      style={styles.playlistCard}
      onPress={() => navigation.navigate('PlaylistDetail', { playlist: item })}
      activeOpacity={0.7}
    >
      <View style={styles.playlistIcon}>
        <MaterialIcons 
          name="queue-music" 
          size={32} 
          color={theme.colors.primary} 
        />
      </View>
      <View style={styles.playlistInfo}>
        <Text style={styles.playlistName}>{item.name}</Text>
        {item.description && (
          <Text style={styles.playlistDescription} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        <View style={styles.playlistMeta}>
          <MaterialIcons name="music-note" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.playlistCount}>
            {item.hymnCount} {item.hymnCount === 1 ? 'hymn' : 'hymns'}
          </Text>
          <Text style={styles.playlistDot}>•</Text>
          <Text style={styles.playlistDate}>
            {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeletePlaylist(item.id, item.name)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <MaterialIcons name="delete-outline" size={24} color={theme.colors.error} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>My Playlists</Text>
      <Text style={styles.headerSubtitle}>
        Create and organize your favorite hymns
      </Text>
    </View>
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
        {renderHeader()}
        <EmptyState
          icon="lock-outline"
          title="Sign in Required"
          message="Please sign in to create and manage playlists"
          actionText="Sign In"
          onAction={() => navigation.navigate('Login')}
        />
      </SafeAreaView>
    );
  }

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
          title="Failed to load playlists"
          message="There was an error loading your playlists"
          onRetry={loadPlaylists}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      
      {renderHeader()}

      <FlatList
        data={playlists}
        renderItem={renderPlaylistItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            icon="queue-music"
            title="No Playlists Yet"
            message="Create your first playlist to organize your favorite hymns"
            actionText="Create Playlist"
            onAction={() => setShowCreateModal(true)}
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

      {/* Create Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowCreateModal(true)}
        activeOpacity={0.8}
      >
        <MaterialIcons name="add" size={28} color={theme.colors.white} />
      </TouchableOpacity>

      {/* Create Playlist Modal */}
      <Modal
        visible={showCreateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Playlist</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <MaterialIcons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Playlist name"
              placeholderTextColor={theme.colors.textSecondary}
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
              autoFocus
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Description (optional)"
              placeholderTextColor={theme.colors.textSecondary}
              value={newPlaylistDescription}
              onChangeText={setNewPlaylistDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[styles.createButton, creating && styles.createButtonDisabled]}
              onPress={handleCreatePlaylist}
              disabled={creating}
              activeOpacity={0.7}
            >
              <Text style={styles.createButtonText}>
                {creating ? 'Creating...' : 'Create Playlist'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    padding: 20,
    backgroundColor: theme.colors.primary,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: theme.colors.white,
    opacity: 0.9,
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  playlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    ...theme.shadows.sm,
  },
  playlistIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playlistInfo: {
    flex: 1,
    marginLeft: 16,
  },
  playlistName: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  playlistDescription: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: 8,
    lineHeight: 20,
  },
  playlistMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playlistCount: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginLeft: 4,
  },
  playlistDot: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginHorizontal: 8,
  },
  playlistDate: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  deleteButton: {
    padding: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.lg,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    color: theme.colors.text,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  textArea: {
    height: 80,
  },
  createButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PlaylistsScreen;


