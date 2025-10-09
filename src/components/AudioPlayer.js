import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';
import LoadingSpinner from './LoadingSpinner';
import { useAudio } from '../context/EnhancedAudioContext';

const { width } = Dimensions.get('window');

const AudioPlayer = ({
  visible = false,
  onClose,
}) => {
  const {
    isPlaying,
    isLoading,
    currentHymn,
    playbackPosition,
    playbackDuration,
    volume,
    isMuted,
    repeatMode,
    shuffleMode,
    playQueue,
    currentQueueIndex,
    playHymn,
    pauseHymn,
    resumeHymn,
    seekTo,
    setVolumeLevel,
    toggleMute,
    playNext,
    playPrevious,
    setRepeatMode,
    setShuffleMode,
    addToQueue,
    removeFromQueue,
    formatTime,
    downloadAudio,
    isAudioDownloaded,
    isDownloading,
  } = useAudio();

  const [sliderValue, setSliderValue] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [showVolumeControl, setShowVolumeControl] = useState(false);
  const [showPlaybackSpeed, setShowPlaybackSpeed] = useState(false);
  const slideAnim = useRef(new Animated.Value(visible ? 0 : 300)).current;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : 300,
      duration: theme.animations.timing.normal,
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim]);

  useEffect(() => {
    if (!isDragging && playbackDuration > 0) {
      setSliderValue(playbackPosition / playbackDuration);
    }
  }, [playbackPosition, playbackDuration, isDragging]);

  const handleSliderChange = (value) => {
    setSliderValue(value);
    if (playbackDuration > 0) {
      const newTime = value * playbackDuration;
      seekTo(newTime);
    }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      pauseHymn();
    } else {
      resumeHymn();
    }
  };

  const handleRepeatMode = () => {
    const modes = ['none', 'one', 'all'];
    const currentIndex = modes.indexOf(repeatMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    setRepeatMode(nextMode);
  };

  const handleShuffleToggle = () => {
    setShuffleMode(!shuffleMode);
  };

  const handleDownload = async () => {
    if (currentHymn) {
      try {
        await downloadAudio(currentHymn);
      } catch (error) {
        Alert.alert('Download Error', error.message);
      }
    }
  };

  const handleAddToQueue = () => {
    if (currentHymn) {
      addToQueue(currentHymn);
      Alert.alert('Added to Queue', `${currentHymn.title} added to playlist`);
    }
  };

  const getRepeatIcon = () => {
    switch (repeatMode) {
      case 'one':
        return 'repeat-one';
      case 'all':
        return 'repeat';
      default:
        return 'repeat';
    }
  };

  const getRepeatColor = () => {
    return repeatMode === 'none' ? theme.colors.textSecondary : theme.colors.primary;
  };

  if (!visible || !currentHymn) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.hymnInfo}>
          <Text style={styles.hymnTitle} numberOfLines={1}>
            {currentHymn?.title || 'Unknown Hymn'}
          </Text>
          <Text style={styles.hymnNumber}>
            {currentHymn?.collection} #{currentHymn?.number}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            onPress={() => setShowQueue(!showQueue)} 
            style={styles.headerButton}
          >
            <MaterialIcons 
              name="queue-music" 
              size={20} 
              color={theme.colors.primary} 
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialIcons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <Text style={styles.timeText}>{formatTime(playbackPosition)}</Text>
        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={1}
            value={sliderValue}
            onValueChange={handleSliderChange}
            onSlidingStart={() => setIsDragging(true)}
            onSlidingComplete={() => setIsDragging(false)}
            minimumTrackTintColor={theme.colors.primary}
            maximumTrackTintColor={theme.colors.lightGray}
            thumbStyle={styles.sliderThumb}
          />
        </View>
        <Text style={styles.timeText}>{formatTime(playbackDuration)}</Text>
      </View>

      {/* Main Controls */}
      <View style={styles.controls}>
        <TouchableOpacity 
          style={styles.controlButton}
          onPress={playPrevious}
        >
          <MaterialIcons name="skip-previous" size={32} color={theme.colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.playButton}
          onPress={handlePlayPause}
          disabled={isLoading}
        >
          {isLoading ? (
            <LoadingSpinner size="small" color={theme.colors.white} />
          ) : (
            <MaterialIcons
              name={isPlaying ? 'pause' : 'play-arrow'}
              size={24}
              color={theme.colors.white}
            />
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.controlButton}
          onPress={playNext}
        >
          <MaterialIcons name="skip-next" size={32} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Secondary Controls */}
      <View style={styles.secondaryControls}>
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={handleRepeatMode}
        >
          <MaterialIcons 
            name={getRepeatIcon()} 
            size={20} 
            color={getRepeatColor()} 
          />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={toggleMute}
        >
          <MaterialIcons 
            name={isMuted ? "volume-off" : "volume-up"} 
            size={20} 
            color={isMuted ? theme.colors.error : theme.colors.primary} 
          />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={handleShuffleToggle}
        >
          <MaterialIcons 
            name="shuffle" 
            size={20} 
            color={shuffleMode ? theme.colors.primary : theme.colors.textSecondary} 
          />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={handleAddToQueue}
        >
          <MaterialIcons name="playlist-add" size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>


      {/* Queue Modal */}
      <Modal
        visible={showQueue}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowQueue(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.queueModal}>
            <View style={styles.queueHeader}>
              <Text style={styles.queueTitle}>Playlist ({playQueue.length})</Text>
              <TouchableOpacity onPress={() => setShowQueue(false)}>
                <MaterialIcons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.queueList}>
              {playQueue.map((hymn, index) => (
                <TouchableOpacity
                  key={`${hymn.id}-${index}`}
                  style={[
                    styles.queueItem,
                    index === currentQueueIndex && styles.currentQueueItem
                  ]}
                  onPress={() => playHymn(hymn)}
                >
                  <View style={styles.queueItemInfo}>
                    <Text style={styles.queueItemTitle} numberOfLines={1}>
                      {hymn.title}
                    </Text>
                    <Text style={styles.queueItemSubtitle}>
                      {hymn.collection} #{hymn.number}
                    </Text>
                  </View>
                  <View style={styles.queueItemActions}>
                    {index === currentQueueIndex && (
                      <MaterialIcons 
                        name="music-note" 
                        size={16} 
                        color={theme.colors.primary} 
                      />
                    )}
                    <TouchableOpacity
                      onPress={() => removeFromQueue(index)}
                      style={styles.removeButton}
                    >
                      <MaterialIcons name="remove-circle" size={20} color={theme.colors.error} />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
              {playQueue.length === 0 && (
                <Text style={styles.emptyQueueText}>No hymns in playlist</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.lg,
    borderTopRightRadius: theme.borderRadius.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    ...theme.shadows.lg,
    maxHeight: '40%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  hymnInfo: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  hymnTitle: {
    ...theme.typography.styles.heading4,
    color: theme.colors.text,
  },
  hymnNumber: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: theme.spacing.sm,
    marginRight: theme.spacing.xs,
  },
  closeButton: {
    padding: theme.spacing.sm,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  timeText: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
    minWidth: 40,
    textAlign: 'center',
  },
  sliderContainer: {
    flex: 1,
    marginHorizontal: theme.spacing.md,
  },
  slider: {
    height: 40,
  },
  sliderThumb: {
    backgroundColor: theme.colors.primary,
    width: 20,
    height: 20,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  controlButton: {
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.sm,
  },
  playButton: {
    backgroundColor: theme.colors.primary,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: theme.spacing.md,
    ...theme.shadows.md,
  },
  secondaryControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  secondaryButton: {
    padding: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  volumeText: {
    ...theme.typography.styles.caption,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  volumeControlContainer: {
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  volumeLabel: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  volumeSliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  volumeSlider: {
    flex: 1,
    height: 30,
    marginHorizontal: theme.spacing.sm,
  },
  volumeThumb: {
    backgroundColor: theme.colors.primary,
    width: 16,
    height: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  queueModal: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.lg,
    borderTopRightRadius: theme.borderRadius.lg,
    maxHeight: '60%',
    ...theme.shadows.lg,
  },
  queueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.lightGray,
  },
  queueTitle: {
    ...theme.typography.styles.heading5,
    color: theme.colors.text,
  },
  queueList: {
    maxHeight: 400,
  },
  queueItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.lightGray,
  },
  currentQueueItem: {
    backgroundColor: theme.colors.primary + '10',
  },
  queueItemInfo: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  queueItemTitle: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.text,
  },
  queueItemSubtitle: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  queueItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  removeButton: {
    padding: theme.spacing.xs,
    marginLeft: theme.spacing.sm,
  },
  emptyQueueText: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    padding: theme.spacing.xl,
  },
});

export default AudioPlayer;
