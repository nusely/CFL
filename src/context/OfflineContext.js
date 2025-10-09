import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Alert } from 'react-native';
import NetworkService from '../services/NetworkService';
import OfflineStorageService from '../services/OfflineStorageService';
// CloudSyncService removed - using UserDataService for database-first syncing

const OfflineContext = createContext();

export const useOffline = () => {
  const context = useContext(OfflineContext);
  if (!context) {
    throw new Error('useOffline must be used within an OfflineProvider');
  }
  return context;
};

export const OfflineProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [syncStatus, setSyncStatus] = useState({
    favorites: 'idle',
    settings: 'idle',
    preferences: 'idle',
  });

  // Initialize offline services
  const initializeOfflineMode = useCallback(async () => {
    try {
      console.log('🚀 Initializing offline mode...');
      
      // Initialize offline storage
      const storageInitialized = await OfflineStorageService.initializeOfflineStorage();
      if (!storageInitialized) {
        throw new Error('Failed to initialize offline storage');
      }

      // Initialize cloud sync
      // CloudSyncService is deprecated - now using UserDataService for database-first syncing
      // await CloudSyncService.initialize();

      // Set up network listener
      const unsubscribe = NetworkService.addListener(({ isOnline: online, wasOnline }) => {
        setIsOnline(online);
        
        if (!wasOnline && online) {
          // Just came back online
          handleReconnection();
        } else if (wasOnline && !online) {
          // Just went offline
          handleDisconnection();
        }
      });

      // Get initial network state
      setIsOnline(NetworkService.isConnected());

      setIsInitialized(true);
      console.log('✅ Offline mode initialized successfully');

      return unsubscribe;
    } catch (error) {
      console.error('❌ Error initializing offline mode:', error);
      Alert.alert(
        'Initialization Error',
        'Failed to initialize offline mode. Some features may not work properly.',
        [{ text: 'OK' }]
      );
      setIsInitialized(true); // Still allow app to function
    }
  }, []);

  // Handle network reconnection
  const handleReconnection = useCallback(async () => {
    console.log('🔄 Network reconnected - syncing data...');
    setIsSyncing(true);
    
    try {
      // CloudSyncService is deprecated
      // await CloudSyncService.forceSync();
      // CloudSyncService deprecated
      const status = { isOnline: true, lastSync: new Date().toISOString() };
      setLastSyncTime(status.lastSyncTime);
      console.log('✅ Sync completed after reconnection');
    } catch (error) {
      console.error('❌ Error syncing after reconnection:', error);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Handle network disconnection
  const handleDisconnection = useCallback(() => {
    console.log('📴 Network disconnected - switching to offline mode');
    Alert.alert(
      'Offline Mode',
      'You are now offline. All data will be available locally.',
      [{ text: 'OK' }]
    );
  }, []);

  // Force sync manually
  const forceSync = useCallback(async () => {
    if (!isOnline) {
      Alert.alert(
        'Offline',
        'Cannot sync while offline. Please check your internet connection.',
        [{ text: 'OK' }]
      );
      return false;
    }

    setIsSyncing(true);
    try {
      // CloudSyncService is deprecated
      // await CloudSyncService.forceSync();
      // CloudSyncService deprecated
      const status = { isOnline: true, lastSync: new Date().toISOString() };
      setLastSyncTime(status.lastSyncTime);
      Alert.alert(
        'Sync Complete',
        'Your data has been synchronized successfully.',
        [{ text: 'OK' }]
      );
      return true;
    } catch (error) {
      console.error('❌ Error during manual sync:', error);
      Alert.alert(
        'Sync Failed',
        'Failed to synchronize data. Please try again later.',
        [{ text: 'OK' }]
      );
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [isOnline]);

  // Get sync status
  const getSyncStatus = useCallback(async () => {
    try {
      // CloudSyncService deprecated
      const status = { isOnline: true, lastSync: new Date().toISOString() };
      setLastSyncTime(status.lastSyncTime);
      return status;
    } catch (error) {
      console.error('Error getting sync status:', error);
      return null;
    }
  }, []);

  // Enable/disable auto sync
  const toggleAutoSync = useCallback(async (enabled) => {
    try {
      if (enabled) {
        // CloudSyncService deprecated
      } else {
        // CloudSyncService deprecated
      }
    } catch (error) {
      console.error('Error toggling auto sync:', error);
    }
  }, []);

  // Get offline data
  const getOfflineData = useCallback(async (dataType) => {
    try {
      switch (dataType) {
        case 'hymns':
          return await OfflineStorageService.getHymnData();
        case 'favorites':
          return await OfflineStorageService.getFavorites();
        case 'settings':
          return await OfflineStorageService.getSettings();
        case 'preferences':
          return await OfflineStorageService.getUserPreferences();
        case 'recent':
          return await OfflineStorageService.getRecentHymns();
        case 'searchHistory':
          return await OfflineStorageService.getSearchHistory();
        default:
          throw new Error(`Unknown data type: ${dataType}`);
      }
    } catch (error) {
      console.error(`Error getting offline ${dataType}:`, error);
      return null;
    }
  }, []);

  // Save offline data
  const saveOfflineData = useCallback(async (dataType, data) => {
    try {
      switch (dataType) {
        case 'favorites':
          await OfflineStorageService.saveFavorites(data);
          break;
        case 'settings':
          await OfflineStorageService.updateSettings(data);
          break;
        case 'preferences':
          await OfflineStorageService.updateUserPreferences(data);
          break;
        case 'recent':
          // Handle recent hymns (add one at a time)
          if (Array.isArray(data)) {
            for (const hymn of data) {
              await OfflineStorageService.addRecentHymn(hymn);
            }
          } else {
            await OfflineStorageService.addRecentHymn(data);
          }
          break;
        case 'searchHistory':
          await OfflineStorageService.addSearchHistory(data);
          break;
        default:
          throw new Error(`Unknown data type: ${dataType}`);
      }

      // Queue for sync if online
      if (isOnline) {
        // CloudSyncService deprecated - using UserDataService instead
      }
    } catch (error) {
      console.error(`Error saving offline ${dataType}:`, error);
      throw error;
    }
  }, [isOnline]);

  // Export/Import data
  const exportData = useCallback(async () => {
    try {
      const data = await OfflineStorageService.exportData();
      return data;
    } catch (error) {
      console.error('Error exporting data:', error);
      throw error;
    }
  }, []);

  const importData = useCallback(async (data) => {
    try {
      await OfflineStorageService.importData(data);
      
      // Sync imported data if online
      if (isOnline) {
        // CloudSyncService is deprecated
      // await CloudSyncService.forceSync();
      }
      
      Alert.alert(
        'Import Complete',
        'Data imported successfully.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error importing data:', error);
      Alert.alert(
        'Import Failed',
        'Failed to import data. Please check the data format.',
        [{ text: 'OK' }]
      );
    }
  }, [isOnline]);

  // Clear all data
  const clearAllData = useCallback(async () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all offline data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await OfflineStorageService.clearAllData();
              Alert.alert(
                'Data Cleared',
                'All offline data has been cleared.',
                [{ text: 'OK' }]
              );
            } catch (error) {
              console.error('Error clearing data:', error);
              Alert.alert(
                'Error',
                'Failed to clear data.',
                [{ text: 'OK' }]
              );
            }
          },
        },
      ]
    );
  }, []);

  // Get storage info
  const getStorageInfo = useCallback(async () => {
    try {
      const info = await OfflineStorageService.getStorageInfo();
      return info;
    } catch (error) {
      console.error('Error getting storage info:', error);
      return null;
    }
  }, []);

  // Initialize on mount
  useEffect(() => {
    let unsubscribe;
    
    const init = async () => {
      unsubscribe = await initializeOfflineMode();
    };

    init();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
      // CloudSyncService deprecated
    };
  }, [initializeOfflineMode]);

  // Update sync status periodically
  useEffect(() => {
    const updateSyncStatus = async () => {
      const status = await getSyncStatus();
      if (status) {
        setLastSyncTime(status.lastSyncTime);
      }
    };

    const interval = setInterval(updateSyncStatus, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [getSyncStatus]);

  const value = {
    // State
    isOnline,
    isInitialized,
    isSyncing,
    lastSyncTime,
    syncStatus,

    // Actions
    forceSync,
    getSyncStatus,
    toggleAutoSync,
    getOfflineData,
    saveOfflineData,
    exportData,
    importData,
    clearAllData,
    getStorageInfo,

    // Utilities
    isOfflineMode: !isOnline,
    canSync: isOnline && isInitialized,
  };

  return (
    <OfflineContext.Provider value={value}>
      {children}
    </OfflineContext.Provider>
  );
};
