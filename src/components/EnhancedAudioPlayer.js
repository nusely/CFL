import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Slider,
  Modal,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAudio } from '../context/EnhancedAudioContext';
import { theme } from '../styles/theme';

const EnhancedAudioPlayer = ({ visible, onClose }) => {
  const {
    currentHymn,
    isPlaying,
    isPaused,
    playbackPosition,
    playbackDuration,
    playbackRate,
    volume,
    isMuted,
    playQueue,
    repeatMode,
    shuffleMode,
    playHymn,
    pauseHymn,
    resumeHymn,
    stopHymn,
    seekTo,
    setRate,
    setVolumeLevel,
    toggleMute,
    playNext,
    playPrevious,
    setRepeatMode,
    setShuffleMode,
    getProgressPercentage,
    formatTime,
  } = useAudio();

  const [showVolumeModal, setShowVolumeModal] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);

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

  const handleRateChange = (rate) => {
    setRate(rate);
    setShowRateModal(false);
  };

  const handleVolumeChange = (vol) => {
    setVolumeLevel(vol);
  };

  const handleRepeatToggle = () => {
    const modes = ['none', 'one', 'all'];
    const currentIndex = modes.indexOf(repeatMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    setRepeatMode(nextMode);
  };

  const handleShuffleToggle = () => {
    setShuffleMode(!shuffleMode);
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

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialIcons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Now Playing</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Hymn Info */}
        <View style={styles.hymnInfo}>
          <Text style={styles.hymnNumber}>#{currentHymn.number}</Text>
          <Text style={styles.hymnTitle}>{currentHymn.title}</Text>
          <Text style={styles.hymnAuthor}>by {currentHymn.author}</Text>
          <View style={styles.collectionBadge}>
            <Text style={styles.collectionText}>{currentHymn.collection}</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <Text style={styles.timeText}>{formatTime(playbackPosition)}</Text>
          <Slider
            style={styles.progressSlider}
            minimumValue={0}
            maximumValue={100}
            value={getProgressPercentage()}
            onValueChange={handleSeek}
            minimumTrackTintColor={theme.colors.primary}
            maximumTrackTintColor={theme.colors.border}
            thumbStyle={styles.sliderThumb}
          />
          <Text style={styles.timeText}>{formatTime(playbackDuration)}</Text>
        </View>

        {/* Main Controls */}
        <View style={styles.mainControls}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={playPrevious}
            disabled={playQueue.length <= 1}
          >
            <MaterialIcons 
              name="skip-previous" 
              size={32} 
              color={playQueue.length <= 1 ? theme.colors.textSecondary : theme.colors.text} 
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.playButton}
            onPress={handlePlayPause}
          >
            <MaterialIcons
              name={isPlaying ? "pause" : "play-arrow"}
              size={48}
              color={theme.colors.white}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={playNext}
            disabled={playQueue.length <= 1}
          >
            <MaterialIcons 
              name="skip-next" 
              size={32} 
              color={playQueue.length <= 1 ? theme.colors.textSecondary : theme.colors.text} 
            />
          </TouchableOpacity>
        </View>

        {/* Secondary Controls */}
        <View style={styles.secondaryControls}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleRepeatToggle}
          >
            <MaterialIcons
              name={getRepeatIcon()}
              size={24}
              color={getRepeatColor()}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => setShowRateModal(true)}
          >
            <Text style={styles.rateText}>{playbackRate}x</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={toggleMute}
          >
            <MaterialIcons
              name={isMuted ? "volume-off" : "volume-up"}
              size={24}
              color={theme.colors.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => setShowVolumeModal(true)}
          >
            <MaterialIcons
              name="volume-up"
              size={24}
              color={theme.colors.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleShuffleToggle}
          >
            <MaterialIcons
              name="shuffle"
              size={24}
              color={shuffleMode ? theme.colors.primary : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Stop Button */}
        <TouchableOpacity style={styles.stopButton} onPress={stopHymn}>
          <MaterialIcons name="stop" size={24} color={theme.colors.white} />
          <Text style={styles.stopButtonText}>Stop</Text>
        </TouchableOpacity>

        {/* Rate Selection Modal */}
        <Modal visible={showRateModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Playback Speed</Text>
              {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                <TouchableOpacity
                  key={rate}
                  style={[
                    styles.rateOption,
                    playbackRate === rate && styles.rateOptionSelected,
                  ]}
                  onPress={() => handleRateChange(rate)}
                >
                  <Text
                    style={[
                      styles.rateOptionText,
                      playbackRate === rate && styles.rateOptionTextSelected,
                    ]}
                  >
                    {rate}x
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowRateModal(false)}
              >
                <Text style={styles.modalCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Volume Modal */}
        <Modal visible={showVolumeModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Volume</Text>
              <Slider
                style={styles.volumeSlider}
                minimumValue={0}
                maximumValue={1}
                value={volume}
                onValueChange={handleVolumeChange}
                minimumTrackTintColor={theme.colors.primary}
                maximumTrackTintColor={theme.colors.border}
                thumbStyle={styles.sliderThumb}
              />
              <Text style={styles.volumeText}>{Math.round(volume * 100)}%</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowVolumeModal(false)}
              >
                <Text style={styles.modalCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  hymnInfo: {
    alignItems: 'center',
    padding: 24,
  },
  hymnNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  hymnTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  hymnAuthor: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  collectionBadge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  collectionText: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  timeText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    minWidth: 40,
    textAlign: 'center',
  },
  progressSlider: {
    flex: 1,
    height: 40,
    marginHorizontal: 16,
  },
  sliderThumb: {
    backgroundColor: theme.colors.primary,
    width: 20,
    height: 20,
  },
  mainControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  controlButton: {
    padding: 16,
  },
  playButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 40,
    padding: 20,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  secondaryControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  secondaryButton: {
    padding: 12,
    alignItems: 'center',
  },
  rateText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.error,
    marginHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  stopButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: theme.colors.cardBackground,
    borderRadius: 12,
    padding: 24,
    minWidth: 200,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
  },
  rateOption: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    width: '100%',
    alignItems: 'center',
  },
  rateOptionSelected: {
    backgroundColor: theme.colors.primary,
  },
  rateOptionText: {
    fontSize: 16,
    color: theme.colors.text,
  },
  rateOptionTextSelected: {
    color: theme.colors.white,
    fontWeight: '600',
  },
  modalCloseButton: {
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  modalCloseText: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  volumeSlider: {
    width: 200,
    height: 40,
    marginVertical: 16,
  },
  volumeText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: '600',
  },
});

export default EnhancedAudioPlayer;
