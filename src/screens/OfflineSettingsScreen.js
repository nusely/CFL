import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useOffline } from '../context/OfflineContext';
import { theme } from '../styles/theme';

const OfflineSettingsScreen = ({ navigation }) => {
  const {
    isOnline,
    isSyncing,
    lastSyncTime,
    forceSync,
    getStorageInfo,
    exportData,
    importData,
    clearAllData,
    toggleAutoSync,
  } = useOffline();

  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [storageInfo, setStorageInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStorageInfo();
  }, []);

  const loadStorageInfo = async () => {
    try {
      const info = await getStorageInfo();
      setStorageInfo(info);
    } catch (error) {
      console.error('Error loading storage info:', error);
    }
  };

  const handleSync = async () => {
    setLoading(true);
    try {
      const success = await forceSync();
      if (success) {
        await loadStorageInfo(); // Refresh storage info after sync
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAutoSync = async (value) => {
    setAutoSyncEnabled(value);
    await toggleAutoSync(value);
  };

  const handleExportData = async () => {
    try {
      setLoading(true);
      const data = await exportData();
      
      // In a real app, you'd save this to a file or share it
      Alert.alert(
        'Export Complete',
        `Data exported successfully. ${Object.keys(data).length} data types exported.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Export Failed', 'Failed to export data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleImportData = () => {
    Alert.alert(
      'Import Data',
      'Import functionality requires file selection. This would be implemented with a file picker in a real app.',
      [{ text: 'OK' }]
    );
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all offline data including favorites, settings, and cached audio. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearAllData();
              await loadStorageInfo();
            } catch (error) {
              Alert.alert('Error', 'Failed to clear data.');
            }
          },
        },
      ]
    );
  };

  const formatStorageSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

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

  const renderSettingItem = (title, subtitle, icon, onPress, rightComponent = null) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} disabled={!onPress}>
      <View style={styles.settingLeft}>
        <View style={styles.iconContainer}>
          <MaterialIcons name={icon} size={24} color={theme.colors.primary} />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightComponent || (
        <MaterialIcons name="chevron-right" size={20} color={theme.colors.textSecondary} />
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Connection Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connection Status</Text>
          
          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <MaterialIcons 
                name={isOnline ? 'wifi' : 'wifi-off'} 
                size={24} 
                color={isOnline ? theme.colors.success : theme.colors.error} 
              />
              <Text style={styles.statusText}>
                {isOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
            
            {lastSyncTime && (
              <View style={styles.statusRow}>
                <MaterialIcons name="cloud-sync" size={20} color={theme.colors.textSecondary} />
                <Text style={styles.statusSubtext}>
                  Last sync: {formatLastSyncTime()}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Sync Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sync Settings</Text>
          
          {renderSettingItem(
            'Auto Sync',
            'Automatically sync data when online',
            'sync',
            null,
            <Switch
              value={autoSyncEnabled}
              onValueChange={handleToggleAutoSync}
              trackColor={{ false: theme.colors.lightGray, true: theme.colors.primary }}
              thumbColor={autoSyncEnabled ? theme.colors.white : theme.colors.textSecondary}
            />
          )}
          
          {renderSettingItem(
            'Manual Sync',
            isOnline ? 'Sync data now' : 'Sync when online',
            'cloud-sync',
            isOnline ? handleSync : null,
            loading ? <ActivityIndicator size="small" color={theme.colors.primary} /> : null
          )}
        </View>

        {/* Storage Information */}
        {storageInfo && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Storage Information</Text>
            
            <View style={styles.storageCard}>
              <View style={styles.storageRow}>
                <MaterialIcons name="storage" size={20} color={theme.colors.textSecondary} />
                <Text style={styles.storageText}>
                  Total Items: {storageInfo.totalKeys}
                </Text>
              </View>
              
              <View style={styles.storageRow}>
                <MaterialIcons name="folder" size={20} color={theme.colors.textSecondary} />
                <Text style={styles.storageText}>
                  Storage Used: {formatStorageSize(storageInfo.estimatedSize)}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>
          
          {renderSettingItem(
            'Export Data',
            'Export all offline data for backup',
            'file-download',
            handleExportData
          )}
          
          {renderSettingItem(
            'Import Data',
            'Import data from backup file',
            'file-upload',
            handleImportData
          )}
          
          {renderSettingItem(
            'Clear All Data',
            'Permanently delete all offline data',
            'delete-forever',
            handleClearData,
            <MaterialIcons name="warning" size={20} color={theme.colors.warning} />
          )}
        </View>

        {/* Offline Features */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Offline Features</Text>
          
          <View style={styles.featureCard}>
            <View style={styles.featureRow}>
              <MaterialIcons name="check-circle" size={20} color={theme.colors.success} />
              <Text style={styles.featureText}>Browse all hymns offline</Text>
            </View>
            
            <View style={styles.featureRow}>
              <MaterialIcons name="check-circle" size={20} color={theme.colors.success} />
              <Text style={styles.featureText}>Search hymns without internet</Text>
            </View>
            
            <View style={styles.featureRow}>
              <MaterialIcons name="check-circle" size={20} color={theme.colors.success} />
              <Text style={styles.featureText}>Access favorites offline</Text>
            </View>
            
            <View style={styles.featureRow}>
              <MaterialIcons name="check-circle" size={20} color={theme.colors.success} />
              <Text style={styles.featureText}>Download audio for offline play</Text>
            </View>
            
            <View style={styles.featureRow}>
              <MaterialIcons name="check-circle" size={20} color={theme.colors.success} />
              <Text style={styles.featureText}>Sync when back online</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginBottom: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.styles.headingSmall,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    marginRight: theme.spacing.md,
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    ...theme.typography.styles.bodyLarge,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.medium,
  },
  settingSubtitle: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  statusCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadows.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  statusText: {
    ...theme.typography.styles.bodyLarge,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.medium,
    marginLeft: theme.spacing.sm,
  },
  statusSubtext: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
  },
  storageCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadows.sm,
  },
  storageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  storageText: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
  },
  featureCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadows.sm,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  featureText: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
  },
});

export default OfflineSettingsScreen;
