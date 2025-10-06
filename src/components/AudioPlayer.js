import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Slider,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';
import LoadingSpinner from './LoadingSpinner';

const { width } = Dimensions.get('window');

const AudioPlayer = ({
  hymn,
  isPlaying = false,
  isLoading = false,
  currentTime = 0,
  duration = 0,
  onPlay,
  onPause,
  onSeek,
  onClose,
  visible = false,
}) => {
  const [sliderValue, setSliderValue] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const slideAnim = useState(new Animated.Value(visible ? 0 : 300))[0];

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : 300,
      duration: theme.animations.timing.normal,
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim]);

  useEffect(() => {
    if (!isDragging && duration > 0) {
      setSliderValue(currentTime / duration);
    }
  }, [currentTime, duration, isDragging]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSliderChange = (value) => {
    setSliderValue(value);
    if (duration > 0) {
      const newTime = value * duration;
      onSeek && onSeek(newTime);
    }
  };

  if (!visible) return null;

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
            {hymn?.title || 'Unknown Hymn'}
          </Text>
          <Text style={styles.hymnNumber}>
            {hymn?.collection} #{hymn?.number}
          </Text>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <MaterialIcons name="close" size={24} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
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
        <Text style={styles.timeText}>{formatTime(duration)}</Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.controlButton}>
          <MaterialIcons name="skip-previous" size={32} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.playButton}
          onPress={isPlaying ? onPause : onPlay}
          disabled={isLoading}
        >
          {isLoading ? (
            <LoadingSpinner size="small" color={theme.colors.white} />
          ) : (
            <MaterialIcons
              name={isPlaying ? 'pause' : 'play-arrow'}
              size={40}
              color={theme.colors.white}
            />
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton}>
          <MaterialIcons name="skip-next" size={32} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Waveform placeholder */}
      <View style={styles.waveformContainer}>
        <View style={styles.waveform}>
          {[...Array(20)].map((_, index) => (
            <View
              key={index}
              style={[
                styles.waveBar,
                {
                  height: Math.random() * 30 + 10,
                  backgroundColor: isPlaying 
                    ? theme.colors.primary 
                    : theme.colors.lightGray,
                },
              ]}
            />
          ))}
        </View>
      </View>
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
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
    paddingHorizontal: theme.spacing.md,
    ...theme.shadows.lg,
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
    marginBottom: theme.spacing.lg,
  },
  controlButton: {
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.sm,
  },
  playButton: {
    backgroundColor: theme.colors.primary,
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: theme.spacing.md,
    ...theme.shadows.md,
  },
  waveformContainer: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
  },
  waveBar: {
    width: 3,
    marginHorizontal: 1,
    borderRadius: 2,
  },
});

export default AudioPlayer;
