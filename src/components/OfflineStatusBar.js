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
    if (!isOnline) {
      return {
        icon: 'wifi-off',
        text: 'Offline Mode',
        color: theme.colors.warning,
        backgroundColor: '#FFF3CD',
      };
    }

    if (isSyncing) {
      return {
        icon: 'sync',
        text: 'Syncing...',
        color: theme.colors.info,
        backgroundColor: '#D1ECF1',
      };
    }

    if (lastSyncTime) {
      const timeSinceSync = Date.now() - new Date(lastSyncTime).getTime();
      const minutesSinceSync = Math.floor(timeSinceSync / 60000);
      
      if (minutesSinceSync < 5) {
        return {
          icon: 'cloud-done',
          text: 'Synced',
          color: theme.colors.success,
          backgroundColor: '#D4EDDA',
        };
      } else {
        return {
          icon: 'cloud-sync',
          text: 'Sync Available',
          color: theme.colors.info,
          backgroundColor: '#D1ECF1',
        };
      }
    }

    return {
      icon: 'cloud-off',
      text: 'Not Synced',
      color: theme.colors.textSecondary,
      backgroundColor: theme.colors.lightGray,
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
        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <MaterialIcons name="wifi" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.detailText}>
              Connection: {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
          
          {isOnline && (
            <View style={styles.detailRow}>
              <MaterialIcons name="cloud" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.detailText}>
                Last Sync: {formatLastSyncTime()}
              </Text>
            </View>
          )}
          
          <View style={styles.detailRow}>
            <MaterialIcons name="storage" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.detailText}>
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
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  mainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  icon: {
    marginRight: theme.spacing.sm,
  },
  statusText: {
    ...theme.typography.styles.bodySmall,
    fontWeight: theme.typography.fontWeights.medium,
    marginRight: theme.spacing.sm,
  },
  timeText: {
    ...theme.typography.styles.caption,
    opacity: 0.8,
  },
  detailsContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  detailText: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
  },
});

export default OfflineStatusBar;
