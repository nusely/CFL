import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import LocalAnalyticsService from '../services/LocalAnalyticsService';
import AudioManagementService from '../services/AudioManagementService';
import SupabaseService from '../services/SupabaseService';
import InteractionTrackingService from '../services/InteractionTrackingService';

const AudioContext = createContext();

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};

export const AudioProvider = ({ children }) => {
  // Audio state
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentHymn, setCurrentHymn] = useState(null);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [isMuted, setIsMuted] = useState(true); // Default to muted
  
  // Download state
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadedAudios, setDownloadedAudios] = useState({});
  
  // Queue state
  const [playQueue, setPlayQueue] = useState([]);
  const [currentQueueIndex, setCurrentQueueIndex] = useState(0);
  const [repeatMode, setRepeatMode] = useState('none'); // 'none', 'one', 'all'
  const [shuffleMode, setShuffleMode] = useState(false);
  
  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const positionUpdateInterval = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    initializeAudio();
    loadDownloadedAudios();
    loadPlayQueue();
    return () => {
      if (positionUpdateInterval.current) {
        clearInterval(positionUpdateInterval.current);
      }
      if (audioRef.current) {
        audioRef.current.unloadAsync();
      }
    };
  }, []);

  // Initialize audio for background playback
  const initializeAudio = async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
        // Remove problematic interruption modes for now
      });
      console.log('✅ Audio mode set for background playback');
    } catch (error) {
      console.error('Failed to set audio mode:', error);
    }
  };

  // Load downloaded audios from storage (user-specific)
  const loadDownloadedAudios = async (userId = null) => {
    try {
      // Get current user if not provided
      if (!userId) {
        const { user } = await SupabaseService.getCurrentUser();
        userId = user?.id;
      }
      
      if (!userId) {
        console.log('📥 No user logged in, skipping download load');
        setDownloadedAudios({});
        return;
      }
      
      // Load downloads for THIS user only
      const storageKey = `downloadedAudios_${userId}`;
      const audios = await AsyncStorage.getItem(storageKey);
      if (audios) {
        setDownloadedAudios(JSON.parse(audios));
        console.log(`📥 Loaded downloads for user: ${userId}`);
      } else {
        setDownloadedAudios({});
        console.log(`📥 No downloads found for user: ${userId}`);
      }
    } catch (error) {
      console.error('Failed to load downloaded audios:', error);
      setDownloadedAudios({});
    }
  };

  // Load play queue from storage
  const loadPlayQueue = async () => {
    try {
      // Try to load from Supabase first if user is authenticated
      const { user } = await SupabaseService.getCurrentUser();
      if (user) {
        try {
          const playlist = await SupabaseService.getUserPlaylist(user.id);
          if (playlist && playlist.length > 0) {
            setPlayQueue(playlist);
            console.log(`✅ Loaded ${playlist.length} hymns from Supabase playlist`);
            return;
          }
        } catch (error) {
          console.warn('⚠️ Failed to load from Supabase playlist:', error.message);
        }
      }
      
      // Fallback to local storage
      const queue = await AsyncStorage.getItem('playQueue');
      if (queue) {
        setPlayQueue(JSON.parse(queue));
        console.log(`✅ Loaded playlist from local storage`);
      }
    } catch (error) {
      console.error('Failed to load play queue:', error);
    }
  };

  // Save downloaded audios to storage
  const saveDownloadedAudios = async (audios, userId = null) => {
    try {
      // Get current user if not provided
      if (!userId) {
        const { user } = await SupabaseService.getCurrentUser();
        userId = user?.id;
      }
      
      if (!userId) {
        console.warn('⚠️ Cannot save downloads: No user logged in');
        return;
      }
      
      // Save downloads for THIS user only
      const storageKey = `downloadedAudios_${userId}`;
      await AsyncStorage.setItem(storageKey, JSON.stringify(audios));
      console.log(`💾 Saved downloads for user: ${userId}`);
    } catch (error) {
      console.error('Failed to save downloaded audios:', error);
    }
  };

  // Start position tracking
  const startPositionTracking = () => {
    if (positionUpdateInterval.current) {
      clearInterval(positionUpdateInterval.current);
    }
    
    positionUpdateInterval.current = setInterval(async () => {
      if (audioRef.current && isPlaying) {
        try {
          const status = await audioRef.current.getStatusAsync();
          if (status.isLoaded) {
            setPlaybackPosition(status.positionMillis || 0);
            setPlaybackDuration(status.durationMillis || 0);
          }
        } catch (error) {
          console.error('Error getting playback position:', error);
        }
      }
    }, 1000);
  };

  // Stop position tracking
  const stopPositionTracking = () => {
    if (positionUpdateInterval.current) {
      clearInterval(positionUpdateInterval.current);
      positionUpdateInterval.current = null;
    }
  };

  // Play hymn
  const playHymn = async (hymn, options = {}) => {
    try {
      setIsLoading(true);
      setError(null);

      // Extract audioFileId from options if provided (for multi-audio tracking)
      const audioFileId = options.audioFileId || hymn.audioFileId || null;

      // Stop current audio
      if (audioRef.current) {
        await audioRef.current.unloadAsync();
      }

      // Set current hymn
      setCurrentHymn(hymn);
      setPlaybackPosition(0);

      // Get audio file path
      let audioUri = hymn.audioFile;
      if (isAudioDownloaded(hymn.id)) {
        // Handle both old format (string) and new format (object with uri)
        const downloadData = downloadedAudios[hymn.id];
        audioUri = typeof downloadData === 'string' ? downloadData : downloadData.uri;
      } else {
        // Generate audio URL using AudioManagementService
        try {
          audioUri = AudioManagementService.getAudioUrl(hymn);
          console.log('🎵 Generated audio URL:', audioUri);
        } catch (error) {
          console.error('Failed to generate audio URL:', error);
          throw new Error('Audio file not available');
        }
      }

      if (!audioUri) {
        throw new Error('Audio file not available');
      }

      // Create and load sound
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        {
          shouldPlay: true,
          isLooping: false,
          volume: isMuted ? 0 : volume,
          rate: playbackRate,
        }
      );

      audioRef.current = newSound;
      setSound(newSound);
      setIsPlaying(true);
      setIsPaused(false);

      // Track play event for analytics
      await LocalAnalyticsService.trackPlay(hymn.id);
      
      // Track play in Supabase for admin analytics
      try {
        const { supabase } = await import('../config/supabase');
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await InteractionTrackingService.trackPlay(user.id, hymn.id, audioFileId);
        }
      } catch (error) {
        console.log('⚠️ Could not track play to Supabase:', error.message);
      }

      // Start position tracking
      startPositionTracking();

      // Set up status update listener
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded) {
          setPlaybackPosition(status.positionMillis || 0);
          setPlaybackDuration(status.durationMillis || 0);
          
          if (status.didJustFinish) {
            handlePlaybackEnd();
          }
        }
      });

    } catch (error) {
      console.error('Error playing hymn:', error);
      setError(error.message);
      Alert.alert('Playback Error', `Failed to play hymn: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Pause playback
  const pauseHymn = async () => {
    try {
      if (audioRef.current) {
        await audioRef.current.pauseAsync();
        setIsPlaying(false);
        setIsPaused(true);
        stopPositionTracking();
      }
    } catch (error) {
      console.error('Error pausing hymn:', error);
    }
  };

  // Resume playback
  const resumeHymn = async () => {
    try {
      if (audioRef.current) {
        await audioRef.current.playAsync();
        setIsPlaying(true);
        setIsPaused(false);
        startPositionTracking();
      }
    } catch (error) {
      console.error('Error resuming hymn:', error);
    }
  };

  // Stop playback
  const stopHymn = async () => {
    try {
      if (audioRef.current) {
        await audioRef.current.stopAsync();
        await audioRef.current.unloadAsync();
        audioRef.current = null;
      }
      
      // Always reset state, even if no audio was playing
      setSound(null);
      setIsPlaying(false);
      setIsPaused(false);
      setPlaybackPosition(0);
      setCurrentHymn(null);
      stopPositionTracking();
    } catch (error) {
      console.error('Error stopping hymn:', error);
      // Even if there's an error, reset the state
      setSound(null);
      setIsPlaying(false);
      setIsPaused(false);
      setPlaybackPosition(0);
      setCurrentHymn(null);
      stopPositionTracking();
    }
  };

  // Seek to position
  const seekTo = async (positionMillis) => {
    try {
      if (audioRef.current) {
        await audioRef.current.setPositionAsync(positionMillis);
        setPlaybackPosition(positionMillis);
      }
    } catch (error) {
      console.error('Error seeking:', error);
    }
  };

  // Set playback rate
  const setRate = async (rate) => {
    try {
      setPlaybackRate(rate);
      if (audioRef.current) {
        await audioRef.current.setRateAsync(rate, true);
      }
    } catch (error) {
      console.error('Error setting playback rate:', error);
    }
  };

  // Set volume
  const setVolumeLevel = async (vol) => {
    try {
      setVolume(vol);
      if (audioRef.current) {
        await audioRef.current.setVolumeAsync(vol);
      }
    } catch (error) {
      console.error('Error setting volume:', error);
    }
  };

  // Toggle mute
  const toggleMute = async () => {
    try {
      const newMuted = !isMuted;
      setIsMuted(newMuted);
      if (audioRef.current) {
        await audioRef.current.setVolumeAsync(newMuted ? 0 : volume);
      }
    } catch (error) {
      console.error('Error toggling mute:', error);
    }
  };

  // Handle playback end
  const handlePlaybackEnd = () => {
    setIsPlaying(false);
    setIsPaused(false);
    stopPositionTracking();
    
    // Handle repeat modes
    if (repeatMode === 'one') {
      // Repeat current hymn
      if (currentHymn) {
        playHymn(currentHymn);
      }
    } else if (repeatMode === 'all' && playQueue.length > 0) {
      // Go to next hymn in queue
      playNext();
    } else if (playQueue.length > 0) {
      // Play next hymn
      playNext();
    }
  };

  // Play next hymn in queue
  const playNext = async () => {
    if (playQueue.length === 0) return;
    
    const nextIndex = (currentQueueIndex + 1) % playQueue.length;
    setCurrentQueueIndex(nextIndex);
    
    if (nextIndex < playQueue.length) {
      await playHymn(playQueue[nextIndex]);
    }
  };

  // Play previous hymn in queue
  const playPrevious = async () => {
    if (playQueue.length === 0) return;
    
    const prevIndex = currentQueueIndex > 0 ? currentQueueIndex - 1 : playQueue.length - 1;
    setCurrentQueueIndex(prevIndex);
    
    if (prevIndex >= 0) {
      await playHymn(playQueue[prevIndex]);
    }
  };

  // Add hymn to queue
  const addToQueue = async (hymn) => {
    const newQueue = [...playQueue, hymn];
    setPlayQueue(newQueue);
    
    // Save to Supabase if user is authenticated
    try {
      const { user } = await SupabaseService.getCurrentUser();
      if (user) {
        await SupabaseService.addToPlaylist(user.id, hymn.id);
        console.log('✅ Added to playlist in Supabase');
      } else {
        // Save to local storage if not authenticated
        await AsyncStorage.setItem('playQueue', JSON.stringify(newQueue));
        console.log('✅ Added to local playlist');
      }
    } catch (error) {
      console.warn('⚠️ Failed to save to playlist:', error.message);
      // Still continue with local storage
      await AsyncStorage.setItem('playQueue', JSON.stringify(newQueue));
    }
  };

  // Remove hymn from queue
  const removeFromQueue = (index) => {
    setPlayQueue(prev => prev.filter((_, i) => i !== index));
  };

  // Clear queue
  const clearQueue = () => {
    setPlayQueue([]);
    setCurrentQueueIndex(0);
  };

  // Download audio for offline use
  const downloadAudio = async (hymn) => {
    try {
      setIsDownloading(true);
      
      // Get the audio URL from audioUrl, audioFile, or audio_url
      const audioUrl = hymn.audioUrl || hymn.audioFile || hymn.audio_url;
      
      if (!audioUrl) {
        throw new Error('No audio file available for this hymn');
      }

      console.log('📥 Downloading audio from:', audioUrl);

      const fileName = `hymn_${hymn.id}.mp3`;
      const localUri = `${FileSystem.documentDirectory}${fileName}`;
      
      // Use createDownloadResumable instead of deprecated downloadAsync
      const downloadResumable = FileSystem.createDownloadResumable(
        audioUrl,
        localUri
      );

      const downloadResult = await downloadResumable.downloadAsync();

      if (downloadResult && downloadResult.uri) {
        const newDownloadedAudios = {
          ...downloadedAudios,
          [hymn.id]: {
            uri: downloadResult.uri,
            hymn: {
              ...hymn, // Store ALL hymn data (verses, author, theme, etc.)
              hasAudio: true,
              audioUrl: audioUrl,
              audioFile: audioUrl,
            },
            downloadedAt: new Date().toISOString(),
          }
        };
        
        setDownloadedAudios(newDownloadedAudios);
        await saveDownloadedAudios(newDownloadedAudios);
        
        // Track download in analytics
        try {
          const { user } = await SupabaseService.getCurrentUser();
          console.log('📊 Tracking download - User:', user ? user.id : 'Guest');
          console.log('📊 Tracking download - Hymn ID:', hymn.id);
          
          if (user) {
            await InteractionTrackingService.trackDownload(user.id, hymn.id);
            console.log('✅ Download tracked in analytics for user:', user.id, 'hymn:', hymn.id);
          } else {
            console.warn('⚠️ Download not tracked: User not authenticated');
          }
        } catch (error) {
          console.error('❌ Failed to track download:', error);
          console.error('❌ Error details:', JSON.stringify(error, null, 2));
        }
        
        console.log('✅ Download complete:', hymn.title);
        Alert.alert('Download Complete', 'Audio downloaded for offline use');
      } else {
        throw new Error('Download failed');
      }
    } catch (error) {
      console.error('❌ Download error:', error);
      Alert.alert('Download Error', `Failed to download audio: ${error.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  // Delete downloaded audio
  const deleteDownloadedAudio = async (hymnId) => {
    try {
      if (downloadedAudios[hymnId]) {
        // Handle both old format (string) and new format (object with uri)
        const downloadData = downloadedAudios[hymnId];
        const fileUri = typeof downloadData === 'string' ? downloadData : downloadData.uri;
        
        await FileSystem.deleteAsync(fileUri);
        
        const newDownloadedAudios = { ...downloadedAudios };
        delete newDownloadedAudios[hymnId];
        
        setDownloadedAudios(newDownloadedAudios);
        await saveDownloadedAudios(newDownloadedAudios);
        
        Alert.alert('Deleted', 'Audio removed from device');
      }
    } catch (error) {
      console.error('Delete error:', error);
      Alert.alert('Delete Error', 'Failed to delete audio file');
    }
  };

  // Check if audio is downloaded
  const isAudioDownloaded = (hymnId) => {
    return downloadedAudios[hymnId] !== undefined;
  };

  // Get all downloaded hymns with their data
  const getDownloadedHymns = () => {
    const hymns = Object.keys(downloadedAudios)
      .map(hymnId => {
        const downloadData = downloadedAudios[hymnId];
        
        // Handle both old format (string) and new format (object with hymn data)
        if (typeof downloadData === 'object' && downloadData.hymn) {
          return downloadData.hymn;
        }
        
        // Old format - return minimal data with proper id conversion
        if (hymnId) {
          return {
            id: parseInt(hymnId) || hymnId,
            hasAudio: true,
            title: `Hymn #${hymnId}`,
            number: hymnId,
            collection: 'Unknown',
          };
        }
        
        return null;
      })
      .filter(hymn => hymn !== null && hymn.id);
    
    console.log('📥 getDownloadedHymns returning:', hymns.length, 'hymns');
    return hymns;
  };

  // Clear all downloads for current user (e.g., on logout)
  const clearDownloads = async () => {
    try {
      const { user } = await SupabaseService.getCurrentUser();
      if (user) {
        const storageKey = `downloadedAudios_${user.id}`;
        await AsyncStorage.removeItem(storageKey);
        console.log(`🗑️ Cleared downloads for user: ${user.id}`);
      }
      setDownloadedAudios({});
    } catch (error) {
      console.error('Failed to clear downloads:', error);
    }
  };

  // Get progress percentage
  const getProgressPercentage = () => {
    if (playbackDuration === 0) return 0;
    return (playbackPosition / playbackDuration) * 100;
  };

  // Format time
  const formatTime = (milliseconds) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const value = {
    // Audio state
    sound,
    isPlaying,
    isPaused,
    currentHymn,
    playbackPosition,
    playbackDuration,
    playbackRate,
    volume,
    isMuted,
    isLoading,
    error,
    
    // Queue state
    playQueue,
    currentQueueIndex,
    repeatMode,
    shuffleMode,
    
    // Download state
    isDownloading,
    downloadedAudios,
    
    // Audio controls
    playHymn,
    pauseHymn,
    resumeHymn,
    stopHymn,
    seekTo,
    setRate,
    setVolumeLevel,
    toggleMute,
    
    // Queue controls
    addToQueue,
    removeFromQueue,
    clearQueue,
    playNext,
    playPrevious,
    setRepeatMode,
    setShuffleMode,
    
    // Download controls
    downloadAudio,
    deleteDownloadedAudio,
    isAudioDownloaded,
    getDownloadedHymns,
    clearDownloads,
    loadDownloadedAudios,
    
    // Utility functions
    getProgressPercentage,
    formatTime,
  };

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  );
};
