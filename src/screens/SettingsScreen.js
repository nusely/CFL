import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  Alert,
  StatusBar,
  ScrollView,
  Linking,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymn } from '../context/SimpleHymnContext';
import { useAuth } from '../context/AuthContext';
import { theme } from '../styles/theme';
import { clearAllData } from '../utils/storage';
import { getAllHymns, getHymnsByCollection } from '../data';

const SettingsScreen = ({ navigation }) => {
  const { settings, updateAppSettings, favorites, recent } = useHymn();
  const { user, isAuthenticated, signOut } = useAuth();
  const [localSettings, setLocalSettings] = useState(settings);
  const [appStats, setAppStats] = useState({
    totalHymns: 0,
    lisHymns: 0,
    tabHymns: 0,
    othersHymns: 0,
    favoritesCount: 0,
    recentCount: 0,
  });

  useEffect(() => {
    setLocalSettings(settings);
    
    // Calculate app statistics
    const allHymns = getAllHymns();
    const lisHymns = getHymnsByCollection('LIS');
    const tabHymns = getHymnsByCollection('TAB');
    const othersHymns = getHymnsByCollection('Others');
    
    setAppStats({
      totalHymns: allHymns.length,
      lisHymns: lisHymns.length,
      tabHymns: tabHymns.length,
      othersHymns: othersHymns.length,
      favoritesCount: favorites.length,
      recentCount: recent.length,
    });
  }, [settings, favorites, recent]);

  const handleSettingChange = async (key, value) => {
    const newSettings = { ...localSettings, [key]: value };
    setLocalSettings(newSettings);
    await updateAppSettings(newSettings);
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out? Your data will be saved in the cloud.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            const result = await signOut();
            if (result.success) {
              Alert.alert('Success', 'You have been signed out', [
                { text: 'OK', onPress: () => navigation.navigate('Login') }
              ]);
            } else {
              Alert.alert('Error', result.error || 'Failed to sign out');
            }
          },
        },
      ]
    );
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will remove all your favorites, recent hymns, and settings. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            const success = await clearAllData();
            if (success) {
              Alert.alert('Success', 'All data has been cleared');
            } else {
              Alert.alert('Error', 'Failed to clear data');
            }
          },
        },
      ]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      'About CFL Hymnal',
      'CFL Hymnal v1.0.0\n\nA digital hymnal for the CFL community featuring:\n• LIS (Lives in Song) hymns\n• TAB (The Ancient Book) hymns\n• Audio playback support\n• Offline functionality\n\nMade with ❤️ for the CFL community',
      [{ text: 'OK' }]
    );
  };

  const handleFeedback = () => {
    Alert.alert(
      'Send Feedback',
      'Help us improve the app by sharing your feedback',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'WhatsApp', 
          onPress: () => {
            Linking.openURL('https://wa.me/233204543372?text=CFL%20Hymnal%20Feedback');
          }
        },
        { 
          text: 'Email', 
          onPress: () => {
            Linking.openURL('mailto:cimonstechnologies@gmail.com?subject=CFL Hymnal Feedback');
          }
        },
      ]
    );
  };

  const renderSettingItem = (title, subtitle, value, onValueChange, type = 'switch') => (
    <View style={styles.settingItem}>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      <View style={styles.settingControl}>
        {type === 'switch' ? (
          <Switch
            value={value}
            onValueChange={onValueChange}
            trackColor={{ false: theme.colors.lightGray, true: theme.colors.primary }}
            thumbColor={value ? theme.colors.white : theme.colors.gray}
          />
        ) : (
          <TouchableOpacity onPress={onValueChange} style={styles.buttonControl}>
            <Text style={styles.settingValue}>{value}</Text>
            <MaterialIcons name="chevron-right" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderSectionHeader = (title) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );

  const renderActionButton = (title, subtitle, icon, onPress, color = theme.colors.error) => (
    <TouchableOpacity style={styles.actionButton} onPress={onPress}>
      <View style={styles.actionButtonContent}>
        <MaterialIcons name={icon} size={24} color={color} />
        <View style={styles.actionButtonText}>
          <Text style={[styles.actionButtonTitle, { color }]}>{title}</Text>
          {subtitle && <Text style={styles.actionButtonSubtitle}>{subtitle}</Text>}
        </View>
        <MaterialIcons name="chevron-right" size={20} color={color} />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Appearance Settings */}
        {renderSectionHeader('Appearance')}
        
        <View style={styles.section}>
          {renderSettingItem(
            'Dark Mode',
            'Switch between light and dark themes',
            localSettings.isDarkMode,
            (value) => handleSettingChange('isDarkMode', value)
          )}
        </View>

        {/* Reading Settings */}
        {renderSectionHeader('Reading')}
        
        <View style={styles.section}>
          {renderSettingItem(
            'Default Font Size',
            'Choose your preferred text size for hymn lyrics',
            localSettings.fontSize,
            () => {
              const sizes = ['small', 'medium', 'large', 'xlarge'];
              const currentIndex = sizes.indexOf(localSettings.fontSize);
              const nextIndex = (currentIndex + 1) % sizes.length;
              handleSettingChange('fontSize', sizes[nextIndex]);
            },
            'button'
          )}
        </View>

        {/* Data Management */}
        {renderSectionHeader('Data Management')}
        
        <View style={styles.section}>
          {renderActionButton(
            'Offline & Sync',
            'Manage offline data and cloud synchronization',
            'cloud-sync',
            () => navigation.navigate('OfflineSettings'),
            theme.colors.primary
          )}
          
          {/* Show Sign In/Sign Out based on auth state */}
          {isAuthenticated ? (
            <>
              {renderActionButton(
                'Sign Out',
                user?.email || 'Signed in',
                'logout',
                handleSignOut,
                theme.colors.error
              )}
            </>
          ) : (
            <>
              {renderActionButton(
                'Sign In',
                'Sync your data across devices',
                'login',
                () => navigation.navigate('Login'),
                theme.colors.primary
              )}
            </>
          )}
          
          {renderActionButton(
            'Clear All Data',
            'Remove favorites, recent hymns, and settings',
            'delete-forever',
            handleClearData
          )}
        </View>

        {/* Support */}
        {renderSectionHeader('Support')}
        
        <View style={styles.section}>
          {renderActionButton(
            'Send Feedback',
            'Help us improve the app',
            'feedback',
            handleFeedback,
            theme.colors.primary
          )}
          
          {renderActionButton(
            'About',
            'App information and version',
            'info',
            handleAbout,
            theme.colors.textSecondary
          )}
        </View>

        {/* App Information */}
        {renderSectionHeader('Statistics')}
        
        <View style={styles.section}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>App Version</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Total Hymns</Text>
            <Text style={styles.infoValue}>{appStats.totalHymns}</Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>LIS Hymns</Text>
            <Text style={styles.infoValue}>{appStats.lisHymns}</Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>TAB Hymns</Text>
            <Text style={styles.infoValue}>{appStats.tabHymns}</Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Your Favorites</Text>
            <Text style={styles.infoValue}>{appStats.favoritesCount}</Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Recent Hymns</Text>
            <Text style={styles.infoValue}>{appStats.recentCount}</Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            CFL Hymnal - Songs of Faith & Worship
          </Text>
          <Text style={styles.footerSubtext}>
            Made with ❤️ for the CFL community
          </Text>
        </View>
      </ScrollView>
    </View>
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
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.colors.lightGray,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  section: {
    backgroundColor: theme.colors.surface,
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.text,
    marginBottom: 4,
  },
  settingSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  settingControl: {
    marginLeft: 16,
  },
  settingValue: {
    fontSize: 16,
    color: theme.colors.text,
    marginRight: 8,
  },
  buttonControl: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  actionButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButtonText: {
    flex: 1,
    marginLeft: 16,
  },
  actionButtonTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  actionButtonSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoLabel: {
    fontSize: 16,
    color: theme.colors.text,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.textSecondary,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  footerText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  footerSubtext: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default SettingsScreen;
