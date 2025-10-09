import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';
import { supabase } from '../config/supabase';

const AddToPlaylistModal = ({ visible, onClose, hymn, userId }) => {
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateNew, setShowCreateNew] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (visible && userId) {
      loadPlaylists();
    }
  }, [visible, userId]);

  const loadPlaylists = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('playlists')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPlaylists(data || []);
    } catch (err) {
      console.error('❌ Error loading playlists:', err);
      Alert.alert('Error', 'Failed to load playlists');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToPlaylist = async (playlistId, playlistName) => {
    try {
      // Check if hymn already exists in playlist
      const { data: existing } = await supabase
        .from('playlist_hymns')
        .select('*')
        .eq('playlist_id', playlistId)
        .eq('hymn_id', hymn.id)
        .single();

      if (existing) {
        Alert.alert('Already Added', `This hymn is already in "${playlistName}"`);
        return;
      }

      // Add hymn to playlist
      const { error } = await supabase
        .from('playlist_hymns')
        .insert([
          {
            playlist_id: playlistId,
            hymn_id: hymn.id,
          },
        ]);

      if (error) throw error;

      Alert.alert('Success', `Added to "${playlistName}"`);
      onClose();
    } catch (err) {
      console.error('❌ Error adding to playlist:', err);
      Alert.alert('Error', 'Failed to add hymn to playlist');
    }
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
            user_id: userId,
            name: newPlaylistName.trim(),
            is_public: false,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      // Add hymn to the new playlist
      await handleAddToPlaylist(data.id, data.name);
      setNewPlaylistName('');
      setShowCreateNew(false);
      await loadPlaylists();
    } catch (err) {
      console.error('❌ Error creating playlist:', err);
      Alert.alert('Error', 'Failed to create playlist');
    } finally {
      setCreating(false);
    }
  };

  const renderPlaylistItem = ({ item }) => (
    <TouchableOpacity
      style={styles.playlistItem}
      onPress={() => handleAddToPlaylist(item.id, item.name)}
      activeOpacity={0.7}
    >
      <MaterialIcons name="queue-music" size={24} color={theme.colors.primary} />
      <View style={styles.playlistInfo}>
        <Text style={styles.playlistName}>{item.name}</Text>
        {item.description && (
          <Text style={styles.playlistDescription} numberOfLines={1}>
            {item.description}
          </Text>
        )}
      </View>
      <MaterialIcons name="add" size={24} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Add to Playlist</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <MaterialIcons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.hymnInfo}>
            <Text style={styles.hymnTitle} numberOfLines={1}>
              {hymn?.title}
            </Text>
            <Text style={styles.hymnCollection}>{hymn?.collection}</Text>
          </View>

          {showCreateNew ? (
            <View style={styles.createNewContainer}>
              <TextInput
                style={styles.input}
                placeholder="New playlist name"
                placeholderTextColor={theme.colors.textSecondary}
                value={newPlaylistName}
                onChangeText={setNewPlaylistName}
                autoFocus
              />
              <View style={styles.createActions}>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton]}
                  onPress={() => {
                    setShowCreateNew(false);
                    setNewPlaylistName('');
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.createButton, creating && styles.buttonDisabled]}
                  onPress={handleCreatePlaylist}
                  disabled={creating}
                >
                  {creating ? (
                    <ActivityIndicator size="small" color={theme.colors.white} />
                  ) : (
                    <Text style={styles.createButtonText}>Create</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={styles.createNewButton}
                onPress={() => setShowCreateNew(true)}
                activeOpacity={0.7}
              >
                <MaterialIcons name="add-circle-outline" size={24} color={theme.colors.primary} />
                <Text style={styles.createNewText}>Create New Playlist</Text>
              </TouchableOpacity>

              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                </View>
              ) : playlists.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No playlists yet</Text>
                  <Text style={styles.emptySubtext}>Create one to get started</Text>
                </View>
              ) : (
                <FlatList
                  data={playlists}
                  renderItem={renderPlaylistItem}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.listContent}
                />
              )}
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  hymnInfo: {
    padding: 16,
    backgroundColor: '#FF6B6B', // Coral red background
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  hymnTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF', // White text
    marginBottom: 4,
  },
  hymnCollection: {
    fontSize: 14,
    color: '#FFFFFF', // White text
    fontStyle: 'italic', // Italicized
  },
  createNewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: 12,
  },
  createNewText: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  createNewContainer: {
    padding: 16,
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
  createActions: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cancelButtonText: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  createButton: {
    backgroundColor: theme.colors.primary,
  },
  createButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  listContent: {
    padding: 16,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: theme.colors.background,
    marginBottom: 8,
    gap: 12,
  },
  playlistInfo: {
    flex: 1,
  },
  playlistName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 2,
  },
  playlistDescription: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: theme.colors.text,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
});

export default AddToPlaylistModal;

