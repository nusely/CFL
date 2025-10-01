import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAudio } from '../context/EnhancedAudioContext';
import { theme } from '../styles/theme';

const PersistentAudioPlayer = () => {
  const {
    currentHymn,
    isPlaying,
    isPaused,
    playbackPosition,
    playbackDuration,
    playbackRate,
    volume,
    isMuted,
    playHymn,
    pauseHymn,
    resumeHymn,
    stopHymn,
    seekTo,
    setRate,
    setVolumeLevel,
    toggleMute,
    getProgressPercentage,
    formatTime,
  } = useAudio();

  // Don't show if no hymn is playing
  if (!currentHymn) return null;

  const handlePlayPause = () => {
    if (isPlaying) {
      pauseHymn();
    } else {
      resumeHymn();
    }
  };

  const handleSeek = (value) => {
    const position = (value / 100) * playbackDuration;
    seekTo(position);
  };

  const handleRateChange = () => {
    const rates = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
    const currentIndex = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIndex + 1) % rates.length];
    setRate(nextRate);
  };

  const handleClose = () => {
    stopHymn();
  };

  const progress = getProgressPercentage();

  return (
    <View style={styles.container}>
      {/* Progress Bar */}
      <View style={styles.progressBar}>
        <View 
          style={[
            styles.progressFill, 
            { width: `${progress}%` }
          ]} 
        />
      </View>

      {/* Player Content */}
      <View style={styles.content}>
        {/* Close Button */}
        <TouchableOpacity
          style={styles.closeButton}
          onPress={handleClose}
        >
          <MaterialIcons
            name="close"
            size={20}
            color={theme.colors.textSecondary}
          />
        </TouchableOpacity>

        {/* Hymn Info */}
        <View style={styles.hymnInfo}>
          <Text style={styles.hymnNumber}>#{currentHymn.number}</Text>
          <Text style={styles.hymnTitle} numberOfLines={1}>
            {currentHymn.title}
          </Text>
          <Text style={styles.hymnAuthor} numberOfLines={1}>
            by {currentHymn.author}
          </Text>
        </View>

        {/* Main Controls */}
        <View style={styles.controls}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={handlePlayPause}
          >
            <MaterialIcons
              name={isPlaying ? "pause" : "play-arrow"}
              size={28}
              color={theme.colors.primary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={stopHymn}
          >
            <MaterialIcons
              name="stop"
              size={24}
              color={theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Secondary Controls */}
        <View style={styles.secondaryControls}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleRateChange}
          >
            <Text style={styles.rateText}>{playbackRate}x</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={toggleMute}
          >
            <MaterialIcons
              name={isMuted ? "volume-off" : "volume-up"}
              size={20}
              color={theme.colors.text}
            />
          </TouchableOpacity>
        </View>

        {/* Time Display */}
        <View style={styles.timeInfo}>
          <Text style={styles.timeText}>
            {formatTime(playbackPosition)}
          </Text>
          <Text style={styles.timeSeparator}>/</Text>
          <Text style={styles.timeText}>
            {formatTime(playbackDuration)}
          </Text>
        </View>
      </View>

      {/* Seek Bar */}
      <View style={styles.seekContainer}>
        <View style={styles.seekBar}>
          <TouchableOpacity
            style={styles.seekButton}
            onPress={() => seekTo(Math.max(0, playbackPosition - 10000))} // -10 seconds
          >
            <MaterialIcons name="replay-10" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          
          <View style={styles.seekSlider}>
            <TouchableOpacity
              style={styles.seekTrack}
              onPress={(event) => {
                const { locationX } = event.nativeEvent;
                const percentage = (locationX / 200) * 100; // Assuming 200px width
                const position = (percentage / 100) * playbackDuration;
                seekTo(position);
              }}
            >
              <View style={styles.seekTrackBackground}>
                <View 
                  style={[
                    styles.seekTrackFill, 
                    { width: `${progress}%` }
                  ]} 
                />
                <View 
                  style={[
                    styles.seekThumb, 
                    { left: `${progress}%` }
                  ]} 
                />
              </View>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity
            style={styles.seekButton}
            onPress={() => seekTo(Math.min(playbackDuration, playbackPosition + 10000))} // +10 seconds
          >
            <MaterialIcons name="forward-10" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  progressBar: {
    height: 3,
    backgroundColor: theme.colors.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 4,
    zIndex: 10,
  },
  hymnInfo: {
    flex: 1,
    marginRight: 12,
  },
  hymnNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primary,
    marginBottom: 2,
  },
  hymnTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 2,
  },
  hymnAuthor: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  controlButton: {
    padding: 8,
    marginHorizontal: 4,
  },
  secondaryControls: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  secondaryButton: {
    padding: 6,
    marginHorizontal: 2,
  },
  rateText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  timeSeparator: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginHorizontal: 2,
  },
  seekContainer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  seekBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seekButton: {
    padding: 8,
  },
  seekSlider: {
    flex: 1,
    marginHorizontal: 8,
  },
  seekTrack: {
    height: 40,
    justifyContent: 'center',
  },
  seekTrackBackground: {
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    position: 'relative',
  },
  seekTrackFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
  },
  seekThumb: {
    position: 'absolute',
    top: -6,
    width: 16,
    height: 16,
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: theme.colors.white,
  },
});

export default PersistentAudioPlayer;
