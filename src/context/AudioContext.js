import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { Audio } from 'expo-audio';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

const AudioContext = createContext();

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};

export const AudioProvider = ({ children }) => {
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentHymn, setCurrentHymn] = useState(null);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadedAudios, setDownloadedAudios] = useState({});
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);

  const positionUpdateInterval = useRef(null);

  useEffect(() => {
    loadDownloadedAudios();
    return () => {
      if (positionUpdateInterval.current) {
        clearInterval(positionUpdateInterval.current);
      }
    };
  }, []);

  const loadDownloadedAudios = async () => {
    try {
      const audios = await AsyncStorage.getItem('downloadedAudios');
      if (audios) {
        setDownloadedAudios(JSON.parse(audios));
      }
    } catch (error) {
      console.error('Failed to load downloaded audios:', error);
    }
  };

  const saveDownloadedAudios = async (audios) => {
    try {
      await AsyncStorage.setItem('downloadedAudios', JSON.stringify(audios));
    } catch (error) {
      console.error('Failed to save downloaded audios:', error);
    }
  };

  const onPlaybackStatusUpdate = (status) => {
    if (status.isLoaded) {
      setPlaybackPosition(status.positionMillis || 0);
      setPlaybackDuration(status.durationMillis || 0);
      setIsPlaying(status.isPlaying);
      
      if (status.didJustFinish) {
        setIsPlaying(false);
        setCurrentHymn(null);
        setPlaybackPosition(0);
        if (sound) {
          sound.unloadAsync();
          setSound(null);
        }
      }
    }
  };

  const playHymn = async (hymn) => {
    try {
      // Stop current playback if any
      if (sound) {
        await sound.unloadAsync();
      }

      setCurrentHymn(hymn);
      
      // Check if audio is downloaded locally
      const localUri = downloadedAudios[hymn.id];
      const audioUrl = localUri || hymn.audioFile || `https://example.com/audio/${hymn.id}.mp3`;
      
      const newSound = await Audio.createAsync(
        { uri: audioUrl },
        { shouldPlay: true, isMuted: isMuted },
        onPlaybackStatusUpdate
      );
      
      setSound(newSound);
      setIsPlaying(true);
      
      // Start position tracking
      startPositionTracking();
      
    } catch (error) {
      console.error('Error playing hymn:', error);
      Alert.alert('Playback Error', `Failed to play ${hymn.title}: ${error.message}`);
    }
  };

  const pauseHymn = async () => {
    try {
      if (sound && isPlaying) {
        await sound.pauseAsync();
        setIsPlaying(false);
      }
    } catch (error) {
      console.error('Error pausing hymn:', error);
      Alert.alert('Pause Error', `Failed to pause: ${error.message}`);
    }
  };

  const resumeHymn = async () => {
    try {
      if (sound && !isPlaying) {
        await sound.playAsync();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error('Error resuming hymn:', error);
      Alert.alert('Resume Error', `Failed to resume: ${error.message}`);
    }
  };

  const stopHymn = async () => {
    try {
      if (sound) {
        await sound.stopAsync();
        await sound.unloadAsync();
        setSound(null);
        setIsPlaying(false);
        setCurrentHymn(null);
        setPlaybackPosition(0);
        if (positionUpdateInterval.current) {
          clearInterval(positionUpdateInterval.current);
        }
      }
    } catch (error) {
      console.error('Error stopping hymn:', error);
      Alert.alert('Stop Error', `Failed to stop: ${error.message}`);
    }
  };

  const seekTo = async (positionMillis) => {
    try {
      if (sound) {
        await sound.setPositionAsync(positionMillis);
        setPlaybackPosition(positionMillis);
      }
    } catch (error) {
      console.error('Error seeking:', error);
    }
  };

  const setPlaybackRateAsync = async (rate) => {
    try {
      if (sound) {
        await sound.setRateAsync(rate, true);
        setPlaybackRate(rate);
      }
    } catch (error) {
      console.error('Error setting playback rate:', error);
    }
  };

  const toggleMute = async () => {
    try {
      if (sound) {
        await sound.setIsMutedAsync(!isMuted);
        setIsMuted(!isMuted);
      }
    } catch (error) {
      console.error('Error toggling mute:', error);
    }
  };

  const startPositionTracking = () => {
    if (positionUpdateInterval.current) {
      clearInterval(positionUpdateInterval.current);
    }
    
    positionUpdateInterval.current = setInterval(async () => {
      if (sound && isPlaying) {
        try {
          const status = await sound.getStatusAsync();
          if (status.isLoaded) {
            setPlaybackPosition(status.positionMillis || 0);
            setPlaybackDuration(status.durationMillis || 0);
          }
        } catch (error) {
          console.error('Error updating position:', error);
        }
      }
    }, 1000);
  };

  const downloadAudio = async (hymn) => {
    if (!hymn.audioFile) {
      Alert.alert('No Audio', 'This hymn does not have an audio file specified.');
      return;
    }

    setIsDownloading(true);
    try {
      const { uri: localUri } = await FileSystem.downloadAsync(
        hymn.audioFile,
        FileSystem.documentDirectory + `audio-${hymn.id}.mp3`
      );
      
      const newDownloadedAudios = { ...downloadedAudios, [hymn.id]: localUri };
      setDownloadedAudios(newDownloadedAudios);
      await saveDownloadedAudios(newDownloadedAudios);
      
      Alert.alert('Download Complete', `${hymn.title} downloaded for offline use!`);
    } catch (error) {
      console.error('Error downloading audio:', error);
      Alert.alert('Download Failed', `Could not download ${hymn.title}: ${error.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const deleteDownloadedAudio = async (hymn) => {
    const localUri = downloadedAudios[hymn.id];
    if (!localUri) {
      Alert.alert('Not Downloaded', 'This audio is not currently downloaded.');
      return;
    }

    try {
      await FileSystem.deleteAsync(localUri);
      const newDownloadedAudios = { ...downloadedAudios };
      delete newDownloadedAudios[hymn.id];
      setDownloadedAudios(newDownloadedAudios);
      await saveDownloadedAudios(newDownloadedAudios);
      
      Alert.alert('Deleted', `${hymn.title} audio removed from offline storage.`);
    } catch (error) {
      console.error('Error deleting audio:', error);
      Alert.alert('Deletion Failed', `Could not delete ${hymn.title} audio: ${error.message}`);
    }
  };

  const isAudioDownloaded = (hymnId) => {
    return !!downloadedAudios[hymnId];
  };

  const value = {
    // State
    sound,
    isPlaying,
    currentHymn,
    playbackPosition,
    playbackDuration,
    isDownloading,
    downloadedAudios,
    playbackRate,
    isMuted,
    
    // Actions
    playHymn,
    pauseHymn,
    resumeHymn,
    stopHymn,
    seekTo,
    setPlaybackRateAsync,
    toggleMute,
    downloadAudio,
    deleteDownloadedAudio,
    isAudioDownloaded,
  };

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
};