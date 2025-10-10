import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useOffline } from '../context/OfflineContext';
import { theme } from '../styles/theme';

const { width } = Dimensions.get('window');

const OfflineStatusBar = ({ onPress }) => {
  const { isOnline, isSyncing, lastSyncTime } = useOffline();
  const [slideAnim] = useState(new Animated.Value(-50));
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    // Slide in/out based on online status
    Animated.timing(slideAnim, {
      toValue: isOnline ? -50 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [isOnline, slideAnim]);

  const getStatusInfo = () => {
    // Always use coral red background with white text/icons
    const baseStyle = {
      color: '#FFFFFF',
      backgroundColor: theme.colors.primary, // Coral red
    };

    if (!isOnline) {
      return {
        icon: 'wifi-off',
        text: 'Offline Mode',
        ...baseStyle,
      };
    }

    if (isSyncing) {
      return {
        icon: 'sync',
        text: 'Syncing...',
        ...baseStyle,
      };
    }

    if (lastSyncTime) {
      const timeSinceSync = Date.now() - new Date(lastSyncTime).getTime();
      const minutesSinceSync = Math.floor(timeSinceSync / 60000);
      
      if (minutesSinceSync < 5) {
        return {
          icon: 'cloud-done',
          text: 'Synced',
          ...baseStyle,
        };
      } else {
        return {
          icon: 'cloud-sync',
          text: 'Sync Available',
          ...baseStyle,
        };
      }
    }

    return {
      icon: 'cloud-off',
      text: 'Not Synced',
      ...baseStyle,
    };
  };

  const statusInfo = getStatusInfo();

  const formatLastSyncTime = () => {
    if (!lastSyncTime) return 'Never';
    
    const timeSinceSync = Date.now() - new Date(lastSyncTime).getTime();
    const minutesSinceSync = Math.floor(timeSinceSync / 60000);
    const hoursSinceSync = Math.floor(minutesSinceSync / 60);
    const daysSinceSync = Math.floor(hoursSinceSync / 24);

    if (daysSinceSync > 0) {
      return `${daysSinceSync} day${daysSinceSync > 1 ? 's' : ''} ago`;
    } else if (hoursSinceSync > 0) {
      return `${hoursSinceSync} hour${hoursSinceSync > 1 ? 's' : ''} ago`;
    } else if (minutesSinceSync > 0) {
      return `${minutesSinceSync} minute${minutesSinceSync > 1 ? 's' : ''} ago`;
    } else {
      return 'Just now';
    }
  };

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      setShowDetails(!showDetails);
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: statusInfo.backgroundColor,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.content}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        <View style={styles.mainContent}>
          <MaterialIcons
            name={statusInfo.icon}
            size={16}
            color={statusInfo.color}
            style={styles.icon}
          />
          <Text style={[styles.statusText, { color: statusInfo.color }]}>
            {statusInfo.text}
          </Text>
          
          {isOnline && lastSyncTime && (
            <Text style={[styles.timeText, { color: statusInfo.color }]}>
              {formatLastSyncTime()}
            </Text>
          )}
        </View>

        <MaterialIcons
          name={showDetails ? 'expand-less' : 'expand-more'}
          size={16}
          color={statusInfo.color}
        />
      </TouchableOpacity>

      {showDetails && (
        <View style={[styles.detailsContainer, { borderTopColor: 'rgba(255,255,255,0.2)' }]}>
          <View style={styles.detailRow}>
            <MaterialIcons name="wifi" size={16} color="#FFFFFF" />
            <Text style={[styles.detailText, { color: '#FFFFFF' }]}>
              Connection: {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
          
          {isOnline && (
            <View style={styles.detailRow}>
              <MaterialIcons name="cloud" size={16} color="#FFFFFF" />
              <Text style={[styles.detailText, { color: '#FFFFFF' }]}>
                Last Sync: {formatLastSyncTime()}
              </Text>
            </View>
          )}
          
          <View style={styles.detailRow}>
            <MaterialIcons name="storage" size={16} color="#FFFFFF" />
            <Text style={[styles.detailText, { color: '#FFFFFF' }]}>
              Mode: {isOnline ? 'Online + Offline' : 'Offline Only'}
            </Text>
          </View>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  mainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  icon: {
    marginRight: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    marginRight: 8,
  },
  timeText: {
    fontSize: 11,
    opacity: 0.7,
  },
  detailsContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderTopWidth: 1,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    fontSize: 12,
    marginLeft: 8,
  },
});

export default OfflineStatusBar;
