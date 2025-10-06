import React, { useState, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Dimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymn } from '../context/SimpleHymnContext';
import { theme } from '../styles/theme';
import HymnCard from '../components/HymnCard';
import { getAllHymns, getHymnsByCollection } from '../data';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation, route }) => {
  const { 
    hymns, 
    favorites, 
    recent, 
    isLoading, 
    getFavoriteHymns, 
    getRecentHymns 
  } = useHymn();
  
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  
  // Reset tab when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      setActiveTab('all');
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    // Simulate refresh delay
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const getDataForTab = () => {
    switch (activeTab) {
      case 'audio':
        return []; // Audio tab will use its own screen
      case 'lis':
        return hymns.filter(hymn => hymn.collection === 'LIS');
      case 'tab':
        return hymns.filter(hymn => hymn.collection === 'TAB');
      case 'others':
        return hymns.filter(hymn => hymn.collection === 'Others');
      default:
        return hymns;
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'audio':
        return 'Audio Hymns';
      case 'lis':
        return 'LIS Hymns';
      case 'tab':
        return 'TAB Hymns';
      case 'others':
        return 'Other Hymns';
      default:
        return 'All Hymns';
    }
  };

  const renderHymn = ({ item }) => (
    <HymnCard
      hymn={item}
      onPress={() => {
        navigation.navigate('HymnDetail', { hymn: item });
      }}
    />
  );

  const renderTabButton = (tabKey, title, icon = null) => (
    <TouchableOpacity
      key={tabKey}
      style={[
        styles.tabButton,
        activeTab === tabKey && styles.activeTabButton,
      ]}
      onPress={() => setActiveTab(tabKey)}
    >
      <View style={styles.tabButtonContent}>
        {icon && (
          <MaterialIcons 
            name={icon} 
            size={title ? 16 : 20} 
            color={activeTab === tabKey ? theme.colors.white : theme.colors.text} 
            style={styles.tabButtonIcon}
          />
        )}
        {title && (
          <Text
            style={[
              styles.tabButtonText,
              activeTab === tabKey && styles.activeTabButtonText,
            ]}
          >
            {title}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderSectionHeader = () => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{getTabTitle()}</Text>
      <Text style={styles.sectionSubtitle}>
        {getDataForTab().length} hymns
      </Text>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateIcon}>🎵</Text>
      <Text style={styles.emptyStateTitle}>No Hymns Found</Text>
      <Text style={styles.emptyStateSubtitle}>Try a different category</Text>
    </View>
  );

  const data = getDataForTab();

  // Show AudioHymnsScreen for audio tab
  if (activeTab === 'audio') {
    return <SpotifyAudioHymnsScreen navigation={navigation} />;
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      
      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <View style={styles.mainTabs}>
          {renderTabButton('all', 'All')}
          {renderTabButton('lis', 'LIS')}
          {renderTabButton('tab', 'TAB')}
          {renderTabButton('others', 'Others')}
        </View>
        <View style={styles.cornerTab}>
          {renderTabButton('audio', '', 'music-note')}
        </View>
      </View>

      {/* Hymn List */}
      <FlatList
        data={data}
        renderItem={renderHymn}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderSectionHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mainTabs: {
    flexDirection: 'row',
    flex: 1,
    gap: 8,
  },
  cornerTab: {
    marginLeft: 16,
  },
  tabButton: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 60,
  },
  activeTabButton: {
    backgroundColor: theme.colors.primary,
  },
  tabButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabButtonIcon: {
    marginRight: 2,
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.text,
    textAlign: 'center',
  },
  activeTabButtonText: {
    color: theme.colors.white,
  },
  listContainer: {
    padding: 16,
    flexGrow: 1,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default HomeScreen;
