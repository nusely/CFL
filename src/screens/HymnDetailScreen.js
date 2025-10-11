import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Share,
  Alert,
  Animated,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymns } from '../context/SimpleHymnContext';
import { useAudio } from '../context/EnhancedAudioContext';
import { useAuth } from '../context/AuthContext';
import { theme } from '../styles/theme';
import FadeInView from '../components/FadeInView';
import LoadingSpinner from '../components/LoadingSpinner';
import AudioPlayer from '../components/AudioPlayer';
import HymnOfTheDayService from '../services/HymnOfTheDayService';
import InteractionTrackingService from '../services/InteractionTrackingService';
import AddToPlaylistModal from '../components/AddToPlaylistModal';
import HymnAudioService from '../services/HymnAudioService';

const HymnDetailScreen = ({ navigation, route }) => {
  const { hymn } = route.params;
  const { hymns, favorites, toggleFavorite, addToRecent, settings } = useHymns();
  const { user } = useAuth();
  const { 
    isPlaying, 
    currentHymn, 
    playHymn, 
    pauseHymn, 
    resumeHymn, 
    stopHymn, 
    downloadAudio, 
    deleteDownloadedAudio, 
    isAudioDownloaded, 
    isDownloading,
    isMuted,
    toggleMute
  } = useAudio();
  
  const [showAudioPlayer, setShowAudioPlayer] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [audioFiles, setAudioFiles] = useState([]);
  const [selectedAudio, setSelectedAudio] = useState(null);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [showAudioVersionsModal, setShowAudioVersionsModal] = useState(false);
  // Use fontSize from settings, with fallback to 'medium'
  const [fontSize, setFontSize] = useState(settings?.fontSize || 'medium');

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

  useEffect(() => {
    if (hymn) {
      addToRecent(hymn.id);
      setIsFavorite(favorites.includes(hymn.id));
      
      // Track hymn view for analytics
      if (user) {
        InteractionTrackingService.trackView(user.id, hymn.id);
      }
      
      // Mute audio by default when entering hymn details
      if (!isMuted) {
        toggleMute();
      }

      // Load audio files for this hymn
      loadAudioFiles();
    }
  }, [hymn, favorites, user]);

  // Update fontSize when settings change
  useEffect(() => {
    if (settings?.fontSize) {
      setFontSize(settings.fontSize);
    }
  }, [settings]);

  // Load available audio files for this hymn
  const loadAudioFiles = async () => {
    if (!hymn || !hymn.id) return;

    setLoadingAudio(true);
    try {
      const files = await HymnAudioService.getAudioFilesForHymn(hymn.id);
      setAudioFiles(files);
      
      // Auto-select primary audio if available
      const primary = files.find(f => f.audio_type === 'primary');
      if (primary) {
        setSelectedAudio(primary);
      } else if (files.length > 0) {
        setSelectedAudio(files[0]);
      }
      
      console.log(`✅ Loaded ${files.length} audio files for hymn ${hymn.id}`);
    } catch (error) {
      console.error('❌ Error loading audio files:', error);
    } finally {
      setLoadingAudio(false);
    }
  };

  const handleToggleFavorite = () => {
    console.log('🔍 DEBUG: Toggling favorite for hymn:', {
      id: hymn.id,
      title: hymn.title,
      number: hymn.number,
      collection: hymn.collection
    });
    toggleFavorite(hymn.id);
    const newFavoriteState = !isFavorite;
    setIsFavorite(newFavoriteState);
    
    // Track favorite action for analytics (only when adding, not removing)
    if (newFavoriteState && user) {
      InteractionTrackingService.trackFavorite(user.id, hymn.id);
    }
  };

  const handleShare = async () => {
    try {
      // Check if this is the hymn of the day (only for logged-in users)
      let isHymnOfTheDay = false;
      if (user) {
        const hymnOfTheDay = await HymnOfTheDayService.getHymnOfTheDay(hymns);
        isHymnOfTheDay = hymnOfTheDay && hymnOfTheDay.id === hymn.id;
      }
      
      let shareText;
      
      if (isHymnOfTheDay) {
        // Use special hymn of the day format
        shareText = HymnOfTheDayService.formatHymnOfTheDayForSharing(hymn);
      } else {
        // Use regular sharing format
        shareText = `**${hymn.title}**\n${hymn.collection} #${hymn.number}\n\n`;

        // Add first verse
        if (hymn.verses && hymn.verses.length > 0) {
          shareText += `Verse 1:\n${hymn.verses[0].text}\n\n`;
        }

        // Add chorus after first verse (if exists)
        if (hymn.chorus && hymn.chorus.text) {
          shareText += `Chorus:\n${hymn.chorus.text}\n\n`;
        }

        // Add remaining verses
        if (hymn.verses && hymn.verses.length > 1) {
          for (let i = 1; i < hymn.verses.length; i++) {
            shareText += `Verse ${i + 1}:\n${hymn.verses[i].text}\n\n`;
          }
        }

        // Add themes if available
        if (hymn.themes && hymn.themes.length > 0) {
          shareText += `Themes: ${hymn.themes.join(', ')}\n\n`;
        }

        // Add CFL branding
        shareText += `Shared from CFL Hymnal App`;
      }

      await Share.share({
        message: shareText,
        title: `${hymn.title} - CFL Hymnal${isHymnOfTheDay ? ' (Hymn of the Day)' : ''}`,
      });
    } catch (error) {
      console.error('Error sharing hymn:', error);
      Alert.alert('Error', 'Unable to share hymn');
    }
  };

  const handleDownloadAction = async () => {
    try {
      // Check if hymn has audio
      if (!hymn.hasAudio && audioFiles.length === 0) {
        Alert.alert('No Audio', 'This hymn does not have an audio version available.');
        return;
      }

      if (isAudioDownloaded(hymn.id)) {
        // If already downloaded, navigate to Downloads tab
        navigation.navigate('SpotifyAudioHymns', { initialTab: 'downloaded' });
      } else {
        // If audioFiles not loaded yet, load them first
        let filesToUse = audioFiles;
        if (audioFiles.length === 0 && hymn.hasAudio) {
          console.log('⏳ Audio files not loaded yet, loading now...');
          try {
            const files = await HymnAudioService.getAudioFilesForHymn(hymn.id);
            filesToUse = files;
            setAudioFiles(files);
            if (files.length > 0 && !selectedAudio) {
              setSelectedAudio(files[0]);
            }
          } catch (error) {
            console.error('❌ Error loading audio files for download:', error);
          }
        }

        // Start download with the correct audio URL
        // Priority: selectedAudio > filesToUse[0] > hymn properties
        let audioUrl = null;
        
        if (selectedAudio?.audio_url) {
          audioUrl = selectedAudio.audio_url;
          console.log('📥 Using selected audio URL:', audioUrl);
        } else if (filesToUse.length > 0) {
          audioUrl = filesToUse[0].audio_url;
          console.log('📥 Using first audio file URL:', audioUrl);
        } else if (hymn.audioUrl || hymn.audioFile || hymn.audio_url) {
          audioUrl = hymn.audioUrl || hymn.audioFile || hymn.audio_url;
          console.log('📥 Using hymn audio URL:', audioUrl);
        }

        if (!audioUrl) {
          Alert.alert('Error', 'Could not find audio URL for this hymn. Please try again.');
          return;
        }

        const hymnToDownload = {
          ...hymn,
          audioFile: audioUrl,
          audioUrl: audioUrl,
          audioFileId: selectedAudio?.id || (audioFiles.length > 0 ? audioFiles[0].id : null),
        };

        console.log('📥 Downloading hymn:', {
          id: hymn.id,
          title: hymn.title,
          audioUrl: audioUrl,
          audioFileId: hymnToDownload.audioFileId
        });

        Alert.alert(
          '📥 Downloading Audio',
          `"${hymn.title}" is being downloaded. You can view the progress in the Audio Hymns > Downloads tab.`,
          [
            {
              text: 'View Downloads',
              onPress: () => {
                navigation.navigate('SpotifyAudioHymns', { initialTab: 'downloaded' });
              }
            },
            {
              text: 'OK',
              style: 'cancel'
            }
          ]
        );
        await downloadAudio(hymnToDownload);
      }
    } catch (error) {
      Alert.alert('Download Error', error.message || 'Failed to download audio');
    }
  };

  const handleAudioAction = async () => {
    try {
      if (!hymn.hasAudio) {
        Alert.alert('No Audio', 'This hymn does not have an audio version available.');
        return;
      }

      const isCurrentHymn = currentHymn && currentHymn.id === hymn.id;
      
      if (isCurrentHymn && isPlaying) {
        await pauseHymn();
      } else if (isCurrentHymn && !isPlaying) {
        await resumeHymn();
      } else {
        await playHymn(hymn);
      }
      
      // Audio will be controlled by persistent bottom player
    } catch (error) {
      Alert.alert('Audio Error', error.message || 'Failed to play audio');
    }
  };

  const getAudioIcon = () => {
    if (!hymn.hasAudio) return 'music-off';
    
    const isCurrentHymn = currentHymn && currentHymn.id === hymn.id;
    
    if (isCurrentHymn && isPlaying) {
      return 'pause';
    } else if (isCurrentHymn && !isPlaying) {
      return 'play-arrow';
    } else {
      return 'play-arrow';
    }
  };

  const getAudioButtonText = () => {
    if (!hymn.hasAudio) return 'No Audio';
    
    const isCurrentHymn = currentHymn && currentHymn.id === hymn.id;
    
    if (isCurrentHymn && isPlaying) {
      return 'Pause';
    } else if (isCurrentHymn && !isPlaying) {
      return 'Resume';
    } else {
      return 'Play Audio';
    }
  };

  const getFontSizeStyle = () => {
    switch (fontSize) {
      case 'small':
        return { fontSize: 16, lineHeight: 26 }; // Was 14, now M
      case 'medium':
        return { fontSize: 18, lineHeight: 30 }; // Was 16, now L
      case 'large':
        return { fontSize: 22, lineHeight: 36 }; // Was 18, now bigger
      case 'xlarge':
        return { fontSize: 26, lineHeight: 42 }; // Was 20, now much bigger
      default:
        return { fontSize: 18, lineHeight: 30 };
    }
  };

  const renderVerse = (verse, index) => (
    <View key={index} style={styles.verseContainer}>
      <Text style={styles.verseNumber}>{verse.number}</Text>
      <Text style={[styles.verseText, getFontSizeStyle()]}>
        {verse.text}
      </Text>
    </View>
  );

  const renderChorus = () => {
    // For TAB hymns, use "GBUGBƆGADZI" instead of "Chorus"
    const chorusLabel = hymn.collection === 'TAB' ? 'GBUGBƆGADZI:' : 'Chorus:';
    
    return (
      <View key="chorus" style={styles.chorusContainer}>
        <Text style={styles.chorusLabel}>{chorusLabel}</Text>
        <Text style={[styles.chorusText, getFontSizeStyle()]}>
          {hymn.chorus.text}
        </Text>
      </View>
    );
  };

  const renderVersesWithChorus = () => {
    const verses = hymn.verses || [];
    const elements = [];
    
    verses.forEach((verse, index) => {
      // Add verse
      elements.push(renderVerse(verse, index));
      
      // Add chorus after first verse
      if (index === 0 && hymn.chorus) {
        elements.push(renderChorus());
      }
    });
    
    return elements;
  };

  const renderFontSizeButtons = () => (
    <View style={styles.fontSizeContainer}>
      <Text style={styles.fontSizeLabel}>Font Size:</Text>
      <View style={styles.fontSizeButtons}>
        {['small', 'medium', 'large', 'xlarge'].map((size) => (
          <TouchableOpacity
            key={size}
            style={[
              styles.fontSizeButton,
              fontSize === size && styles.activeFontSizeButton,
            ]}
            onPress={() => setFontSize(size)}
          >
            <Text
              style={[
                styles.fontSizeButtonText,
                fontSize === size && styles.activeFontSizeButtonText,
              ]}
            >
              {size.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (!hymn) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Hymn not found</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" translucent={false} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.titleSection}>
              <Text style={styles.number}>Hymn #{hymn.number}</Text>
              <Text style={styles.title}>{hymn.title}</Text>
              <Text style={styles.author}>by {hymn.author}</Text>
            </View>
            
            <View style={styles.headerActions}>
              {/* Share Icon */}
              <TouchableOpacity
                style={styles.shareIcon}
                onPress={handleShare}
              >
                <MaterialIcons 
                  name="share" 
                  size={20} 
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Meta Information */}
        <View style={styles.metaContainer}>
          {hymn.composer && (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Composer:</Text>
              <Text style={styles.metaValue}>{hymn.composer}</Text>
            </View>
          )}
          {hymn.key && (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Key:</Text>
              <Text style={styles.metaValue}>{hymn.key}</Text>
            </View>
          )}
        </View>

        {/* Font Size Controls */}
        {renderFontSizeButtons()}

        {/* Verses with Chorus */}
        <View style={styles.versesContainer}>
          {renderVersesWithChorus()}
        </View>

        {/* Tags */}
        <View style={styles.tagsContainer}>
          <Text style={styles.tagsLabel}>Tags:</Text>
          <View style={styles.tagsRow}>
            {hymn.themes.map((theme, index) => (
              <View key={`theme-${hymn.id}-${index}`} style={[styles.tag, { backgroundColor: getThemeColor(theme) }]}>
                <MaterialIcons name="label" size={14} color="#FFFFFF" />
                <Text style={[styles.tagText, { color: '#FFFFFF' }]}>{theme}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Audio Versions Modal */}
      <Modal
        visible={showAudioVersionsModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAudioVersionsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.audioVersionsModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🎵 Audio Versions ({audioFiles.length})</Text>
              <TouchableOpacity onPress={() => setShowAudioVersionsModal(false)}>
                <MaterialIcons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.audioVersionsList}>
              {audioFiles.map((audio) => (
                <TouchableOpacity
                  key={audio.id}
                  style={[
                    styles.audioVersionItem,
                    selectedAudio?.id === audio.id && styles.audioVersionItemSelected
                  ]}
                  onPress={() => {
                    setSelectedAudio(audio);
                    setShowAudioVersionsModal(false);
                    // Auto-play the selected audio
                    const hymnToPlay = {
                      ...hymn,
                      audioFile: audio.audio_url,
                      audioUrl: audio.audio_url,
                      audioFileId: audio.id,
                    };
                    playHymn(hymnToPlay, { audioFileId: audio.id });
                  }}
                >
                  <View style={styles.audioVersionIcon}>
                    <Text style={styles.audioVersionEmoji}>
                      {HymnAudioService.getAudioIcon(audio)}
                    </Text>
                  </View>
                  <View style={styles.audioVersionInfo}>
                    <Text style={[
                      styles.audioVersionLabel,
                      selectedAudio?.id === audio.id && styles.audioVersionLabelSelected
                    ]}>
                      {HymnAudioService.formatAudioLabel(audio)}
                    </Text>
                    {audio.audio_label && (
                      <Text style={styles.audioVersionSubLabel}>{audio.audio_label}</Text>
                    )}
                  </View>
                  {selectedAudio?.id === audio.id && (
                    <MaterialIcons name="check-circle" size={24} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Simple Bottom Action Bar */}
      <View style={styles.bottomActionBar}>
        {/* Favorite Button */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleToggleFavorite}
        >
          <MaterialIcons
            name={isFavorite ? 'favorite' : 'favorite-border'}
            size={28}
            color={isFavorite ? '#FF6B6B' : theme.colors.textSecondary}
          />
        </TouchableOpacity>

        {/* Download Button - Always show for UI consistency */}
        <TouchableOpacity
          style={[
            styles.actionButton,
            (!hymn.hasAudio && audioFiles.length === 0) && styles.actionButtonDisabled
          ]}
          onPress={handleDownloadAction}
          disabled={isDownloading || (!hymn.hasAudio && audioFiles.length === 0)}
        >
          <MaterialIcons
            name={isAudioDownloaded(hymn.id) ? 'check-circle' : 'download'}
            size={28}
            color={
              isAudioDownloaded(hymn.id) 
                ? '#4CAF50' 
                : (!hymn.hasAudio && audioFiles.length === 0)
                  ? theme.colors.border // Inactive/disabled color
                  : theme.colors.textSecondary
            }
          />
        </TouchableOpacity>

        {/* Play/Pause Button - Centered with Audio Count Badge */}
        <View style={styles.playButtonContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.playButton]}
            onPress={async () => {
              const hasAudio = audioFiles.length > 0 || hymn.hasAudio;
              if (hasAudio) {
                if (currentHymn?.id === hymn.id && isPlaying) {
                  await pauseHymn();
                } else if (currentHymn?.id === hymn.id) {
                  await resumeHymn();
                } else {
                  // Use selected audio URL if available, otherwise fallback to hymn audio
                  const hymnToPlay = {
                    ...hymn,
                    audioFile: selectedAudio?.audio_url || hymn.audioFile,
                    audioUrl: selectedAudio?.audio_url || hymn.audioUrl,
                    audioFileId: selectedAudio?.id || null, // Pass audio file ID for tracking
                  };
                  await playHymn(hymnToPlay, { audioFileId: selectedAudio?.id });
                }
              }
            }}
            disabled={!(audioFiles.length > 0 || hymn.hasAudio)}
          >
            <MaterialIcons 
              name={(audioFiles.length > 0 || hymn.hasAudio) ? (isPlaying && currentHymn?.id === hymn.id ? 'pause' : 'play-arrow') : 'music-off'} 
              size={32} 
              color={(audioFiles.length > 0 || hymn.hasAudio) ? "#FFFFFF" : theme.colors.textSecondary} 
            />
          </TouchableOpacity>
          
          {/* Audio Count Badge - Show if more than 1 audio version */}
          {audioFiles.length > 1 && (
            <TouchableOpacity
              style={styles.audioCountBadge}
              onPress={() => setShowAudioVersionsModal(true)}
            >
              <MaterialIcons name="library-music" size={12} color="#FFFFFF" />
              <Text style={styles.audioCountText}>{audioFiles.length}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Add to Playlist Button - Only for authenticated users */}
        {user && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowPlaylistModal(true)}
          >
            <MaterialIcons
              name="playlist-add"
              size={28}
              color={theme.colors.textSecondary}
            />
          </TouchableOpacity>
        )}

        {/* Mute/Unmute Button */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={toggleMute}
        >
          <MaterialIcons
            name={isMuted ? 'volume-off' : 'volume-up'}
            size={28}
            color={isMuted ? theme.colors.textSecondary : theme.colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Add to Playlist Modal */}
      <AddToPlaylistModal
        visible={showPlaylistModal}
        onClose={() => setShowPlaylistModal(false)}
        hymn={hymn}
        userId={user?.id}
      />

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleSection: {
    flex: 1,
    marginRight: 16,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  number: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'left',
    marginBottom: 8,
    lineHeight: 32,
  },
  author: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
    textAlign: 'left',
  },
  metaContainer: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metaLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  metaValue: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  fontSizeContainer: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    marginBottom: 16,
  },
  fontSizeLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 12,
  },
  fontSizeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  fontSizeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.lightGray,
  },
  activeFontSizeButton: {
    backgroundColor: theme.colors.primary,
  },
  fontSizeButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  activeFontSizeButtonText: {
    color: theme.colors.white,
  },
  versesContainer: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    marginBottom: 16,
  },
  verseContainer: {
    marginBottom: 24,
  },
  verseNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  verseText: {
    color: theme.colors.text,
    lineHeight: 24,
  },
  chorusContainer: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.secondary,
  },
  chorusLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.secondary,
    marginBottom: 8,
  },
  chorusText: {
    color: theme.colors.text,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  tagsContainer: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    marginBottom: 16,
  },
  tagsLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.md,
  },
  tagText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  errorText: {
    fontSize: 18,
    color: theme.colors.textSecondary,
  },
  playlistIcon: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
  downloadIcon: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  shareIcon: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  // Bottom Action Bar - Simplified
  bottomActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  actionButton: {
    padding: 12,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 56,
    minHeight: 56,
  },
  actionButtonDisabled: {
    opacity: 0.3,
  },
  playButton: {
    backgroundColor: theme.colors.primary,
    minWidth: 64,
    minHeight: 64,
  },
  playButtonContainer: {
    position: 'relative',
  },
  audioCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: theme.colors.error,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: theme.colors.surface,
  },
  audioCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  // Audio Versions Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  audioVersionsModal: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  audioVersionsList: {
    paddingHorizontal: 20,
  },
  audioVersionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginTop: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  audioVersionItemSelected: {
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderColor: theme.colors.primary,
    borderWidth: 2,
  },
  audioVersionIcon: {
    marginRight: 16,
  },
  audioVersionEmoji: {
    fontSize: 32,
  },
  audioVersionInfo: {
    flex: 1,
  },
  audioVersionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  audioVersionLabelSelected: {
    color: theme.colors.primary,
  },
  audioVersionSubLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
});

export default HymnDetailScreen;
