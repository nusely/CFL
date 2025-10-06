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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymn } from '../context/SimpleHymnContext';
import { useAudio } from '../context/EnhancedAudioContext';
import { theme } from '../styles/theme';
import FadeInView from '../components/FadeInView';
import LoadingSpinner from '../components/LoadingSpinner';
import HymnOfTheDayService from '../services/HymnOfTheDayService';

const HymnDetailScreen = ({ navigation, route }) => {
  const { hymn } = route.params;
  const { hymns, favorites, toggleFavorite, addToRecentHymns, settings } = useHymn();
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
    isDownloading 
  } = useAudio();
  
  const [showAudioPlayer, setShowAudioPlayer] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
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
      addToRecentHymns(hymn.id);
      setIsFavorite(favorites.includes(hymn.id));
    }
  }, [hymn, favorites]);

  // Update fontSize when settings change
  useEffect(() => {
    if (settings?.fontSize) {
      setFontSize(settings.fontSize);
    }
  }, [settings]);

  const handleToggleFavorite = () => {
    toggleFavorite(hymn.id);
    setIsFavorite(!isFavorite);
  };

  const handleShare = async () => {
    try {
      // Check if this is the hymn of the day
      const hymnOfTheDay = await HymnOfTheDayService.getHymnOfTheDay(hymns);
      const isHymnOfTheDay = hymnOfTheDay && hymnOfTheDay.id === hymn.id;
      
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
      if (isAudioDownloaded(hymn.id)) {
        await deleteDownloadedAudio(hymn);
        Alert.alert('Success', 'Audio removed from offline storage');
      } else {
        await downloadAudio(hymn);
        Alert.alert('Success', 'Audio downloaded for offline use');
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
        return { fontSize: 14 };
      case 'medium':
        return { fontSize: 16 };
      case 'large':
        return { fontSize: 18 };
      case 'xlarge':
        return { fontSize: 20 };
      default:
        return { fontSize: 16 };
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
    <SafeAreaView style={styles.container} edges={['top']}>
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

              {/* Download Icon */}
              {hymn.hasAudio && (
                <TouchableOpacity
                  style={styles.downloadIcon}
                  onPress={handleDownloadAction}
                  disabled={isDownloading}
                >
                  <MaterialIcons 
                    name={isAudioDownloaded(hymn.id) ? 'cloud-done' : 'cloud-download'} 
                    size={20} 
                    color={isAudioDownloaded(hymn.id) ? '#4CAF50' : theme.colors.textSecondary}
                  />
                </TouchableOpacity>
              )}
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

      {/* Bottom Action Bar */}
      <View style={styles.bottomActionBar}>
        {/* Heart Button */}
        <TouchableOpacity
          style={styles.heartButton}
          onPress={handleToggleFavorite}
        >
          <MaterialIcons
            name={isFavorite ? 'favorite' : 'favorite-border'}
            size={24}
            color={isFavorite ? '#FF6B6B' : theme.colors.textSecondary}
          />
        </TouchableOpacity>

        {/* Audio Play Button */}
        <TouchableOpacity
          style={[
            styles.audioPlayButton,
            !hymn.hasAudio && styles.inactiveAudioButton
          ]}
          onPress={handleAudioAction}
          disabled={!hymn.hasAudio}
        >
          <MaterialIcons 
            name={getAudioIcon()} 
            size={24} 
            color={hymn.hasAudio ? "#FFFFFF" : theme.colors.textLight} 
          />
        </TouchableOpacity>
      </View>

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
  // Header Action Buttons
  heartButton: {
    padding: 10,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.2)',
    height: 60, // Same height as music player
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  audioPlayButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 22,
    padding: 10,
    height: 60,
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inactiveAudioButton: {
    backgroundColor: theme.colors.lightGray,
    opacity: 0.6,
  },
  glassPlayButton: {
    padding: 12,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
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
  // Bottom Action Bar
  bottomActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: 12, // 6% margin between heart and audio
  },
  musicPlayer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.1)', // Coral red with opacity like heart button
    borderRadius: 22, // Same as heart button
    padding: 12,
    borderWidth: 1,
    borderColor: '#FF6B6B', // Coral red border
    height: 60, // Fixed height to match heart button
  },
  playPauseButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  progressContainer: {
    flex: 1,
    marginRight: 16,
    height: 20,
    justifyContent: 'center',
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255, 107, 107, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FF6B6B', // Coral red progress
    borderRadius: 3,
  },
  speedButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.lightGray,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  speedText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default HymnDetailScreen;
