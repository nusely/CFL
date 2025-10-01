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

const MiniAudioPlayer = ({ onOpenPlayer }) => {
  const {
    currentHymn,
    isPlaying,
    isPaused,
    playbackPosition,
    playbackDuration,
    getProgressPercentage,
    formatTime,
    playHymn,
    pauseHymn,
    resumeHymn,
    stopHymn,
  } = useAudio();

  if (!currentHymn) return null;

  const handlePlayPause = () => {
    if (isPlaying) {
      pauseHymn();
    } else {
      resumeHymn();
    }
  };

  const progress = getProgressPercentage();

  return (
    <TouchableOpacity style={styles.container} onPress={onOpenPlayer}>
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
        <View style={styles.hymnInfo}>
          <Text style={styles.hymnNumber}>#{currentHymn.number}</Text>
          <Text style={styles.hymnTitle} numberOfLines={1}>
            {currentHymn.title}
          </Text>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={handlePlayPause}
          >
            <MaterialIcons
              name={isPlaying ? "pause" : "play-arrow"}
              size={24}
              color={theme.colors.primary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={stopHymn}
          >
            <MaterialIcons
              name="stop"
              size={20}
              color={theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.timeInfo}>
          <Text style={styles.timeText}>
            {formatTime(playbackPosition)} / {formatTime(playbackDuration)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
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
  timeInfo: {
    alignItems: 'flex-end',
  },
  timeText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
});

export default MiniAudioPlayer;
