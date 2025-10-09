import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import PushNotificationService from '../services/PushNotificationService';
import CollectionsThemesService from '../services/CollectionsThemesService';
import AnnouncementsService from '../services/AnnouncementsService';
import RealTimeService from '../services/RealTimeService';

const ServicesContext = createContext();

export const useServices = () => {
  const context = useContext(ServicesContext);
  if (!context) {
    throw new Error('useServices must be used within a ServicesProvider');
  }
  return context;
};

export const ServicesProvider = ({ children }) => {
  const { user } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);
  const [services, setServices] = useState({
    pushNotifications: null,
    collectionsThemes: null,
    announcements: null,
    realTime: null
  });

  useEffect(() => {
    if (user) {
      initializeServices();
    } else {
      cleanupServices();
    }
  }, [user]);

  const initializeServices = async () => {
    try {
      console.log('🚀 Initializing all services...');

      // Initialize Collections & Themes Service
      const collectionsThemes = await CollectionsThemesService.loadCollectionsAndThemes();
      console.log('✅ Collections & Themes Service initialized');

      // Initialize Push Notifications
      try {
        const pushToken = await PushNotificationService.registerForPushNotificationsAsync();
        if (pushToken) {
          PushNotificationService.setupNotificationListeners();
          console.log('✅ Push Notifications Service initialized');
        } else {
          console.log('⚠️ Push Notifications Service skipped (not supported in current environment)');
        }
      } catch (error) {
        console.log('⚠️ Push Notifications Service failed to initialize:', error.message);
      }

      // Initialize Real-time Service
      await RealTimeService.initialize();
      console.log('✅ Real-time Service initialized');

      // Initialize Announcements Service
      await AnnouncementsService.loadAnnouncements();
      console.log('✅ Announcements Service initialized');

      setServices({
        pushNotifications: PushNotificationService,
        collectionsThemes: CollectionsThemesService,
        announcements: AnnouncementsService,
        realTime: RealTimeService
      });

      setIsInitialized(true);
      console.log('🎉 All services initialized successfully!');

    } catch (error) {
      console.error('❌ Error initializing services:', error);
      setIsInitialized(false);
    }
  };

  const cleanupServices = () => {
    try {
      console.log('🧹 Cleaning up services...');
      
      PushNotificationService.cleanup();
      RealTimeService.cleanup();
      
      setServices({
        pushNotifications: null,
        collectionsThemes: null,
        announcements: null,
        realTime: null
      });
      
      setIsInitialized(false);
      console.log('✅ Services cleaned up');
    } catch (error) {
      console.error('❌ Error cleaning up services:', error);
    }
  };

  const refreshServices = async () => {
    if (user) {
      await initializeServices();
    }
  };

  const value = {
    isInitialized,
    services,
    refreshServices,
    // Convenience methods
    getCollections: () => services.collectionsThemes?.getCollections() || [],
    getThemes: () => services.collectionsThemes?.getThemes() || [],
    getThemeColor: (themeName) => services.collectionsThemes?.getThemeColor(themeName) || '#6B7280',
    getCollectionColor: (collectionName) => services.collectionsThemes?.getCollectionColor(collectionName) || '#6B7280',
    getAnnouncements: () => services.announcements?.getUnreadAnnouncements() || [],
    sendTestNotification: () => services.pushNotifications?.sendTestNotification(),
    isRealTimeConnected: () => services.realTime?.isConnectedToRealTime() || false
  };

  return (
    <ServicesContext.Provider value={value}>
      {children}
    </ServicesContext.Provider>
  );
};

export default ServicesContext;
