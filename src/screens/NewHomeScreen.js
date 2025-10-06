import React, { useState, useEffect } from 'react';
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
import { getAllHymns, getHymnsByCollection } from '../data';

const { width } = Dimensions.get('window');

const NewHomeScreen = ({ navigation, route }) => {
  const { 
    hymns, 
    favorites, 
    recent, 
    isLoading 
  } = useHymn();
  
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalHymns: 0,
    lisHymns: 0,
    tabHymns: 0,
    audioHymns: 0,
    favoritesCount: 0,
    recentCount: 0,
  });

  // Calculate stats
  useEffect(() => {
    const allHymns = getAllHymns();
    const lisHymns = getHymnsByCollection('LIS');
    const tabHymns = getHymnsByCollection('TAB');
    const audioHymns = allHymns.filter(hymn => hymn.hasAudio);
    
    setStats({
      totalHymns: allHymns.length,
      lisHymns: lisHymns.length,
      tabHymns: tabHymns.length,
      audioHymns: audioHymns.length,
      favoritesCount: favorites.length,
      recentCount: recent.length,
    });
  }, [hymns, favorites, recent]);

  const onRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  // Get recent hymns (limit to 3)
  const getRecentHymns = () => {
    return recent.slice(0, 3).map(id => hymns.find(hymn => hymn.id === id)).filter(Boolean);
  };

  // Get favorite hymns (limit to 3)
  const getFavoriteHymns = () => {
    return favorites.slice(0, 3).map(id => hymns.find(hymn => hymn.id === id)).filter(Boolean);
  };

  // Get most played hymns (limit to 3)
  const getMostPlayedHymns = () => {
    // For now, return some random hymns. In the future, this could use analytics
    return hymns.filter(hymn => hymn.hasAudio).slice(0, 3);
  };

  const renderQuickAction = (title, subtitle, icon, onPress, color = theme.colors.primary) => (
    <TouchableOpacity style={styles.quickAction} onPress={onPress}>
      <View style={[styles.quickActionIcon, { backgroundColor: color }]}>
        <MaterialIcons name={icon} size={24} color={theme.colors.white} />
      </View>
      <View style={styles.quickActionContent}>
        <Text style={styles.quickActionTitle}>{title}</Text>
        <Text style={styles.quickActionSubtitle}>{subtitle}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );

  const renderCollectionCard = (title, subtitle, icon, count, onPress, color) => (
    <TouchableOpacity style={[styles.collectionCard, { borderLeftColor: color }]} onPress={onPress}>
      <View style={styles.collectionContent}>
        <View style={styles.collectionIcon}>
          <MaterialIcons name={icon} size={24} color={color} />
        </View>
        <View style={styles.collectionText}>
          <Text style={styles.collectionTitle}>{title}</Text>
          <Text style={styles.collectionSubtitle}>{subtitle}</Text>
        </View>
        <View style={styles.collectionCount}>
          <Text style={[styles.collectionCountText, { color }]}>{count}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderHymnPreview = (hymn, onPress) => (
    <TouchableOpacity style={styles.hymnPreview} onPress={onPress}>
      <View style={styles.hymnPreviewContent}>
        <Text style={styles.hymnPreviewNumber}>#{hymn.number}</Text>
        <Text style={styles.hymnPreviewTitle} numberOfLines={1}>{hymn.title}</Text>
        <Text style={styles.hymnPreviewCollection}>{hymn.collection}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={16} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome Header */}
        <View style={styles.welcomeHeader}>
          <Text style={styles.welcomeTitle}>Welcome to CFL Hymnal</Text>
          <Text style={styles.welcomeSubtitle}>Songs of Faith & Worship</Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Access</Text>
          <View style={styles.quickActions}>
            {renderQuickAction(
              'Search Hymns',
              'Find hymns by title, number, or lyrics',
              'search',
              () => navigation.navigate('Search')
            )}
            {renderQuickAction(
              'Audio Hymns',
              `${stats.audioHymns} hymns with audio`,
              'music-note',
              () => navigation.navigate('AudioHymns'),
              theme.colors.accent
            )}
            {renderQuickAction(
              'Favorites',
              `${stats.favoritesCount} saved hymns`,
              'favorite',
              () => navigation.navigate('Favorites'),
              '#E91E63'
            )}
          </View>
        </View>

        {/* Personal Content */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Content</Text>
          
          {/* Recent Hymns */}
          {getRecentHymns().length > 0 && (
            <View style={styles.contentSection}>
              <View style={styles.contentHeader}>
                <Text style={styles.contentTitle}>Recently Viewed</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Recent')}>
                  <Text style={styles.seeAllText}>See All</Text>
                </TouchableOpacity>
              </View>
              {getRecentHymns().map((hymn, index) => (
                <View key={hymn.id}>
                  {renderHymnPreview(hymn, () => navigation.navigate('HymnDetail', { hymn }))}
                  {index < getRecentHymns().length - 1 && <View style={styles.separator} />}
                </View>
              ))}
            </View>
          )}

          {/* Favorite Hymns */}
          {getFavoriteHymns().length > 0 && (
            <View style={styles.contentSection}>
              <View style={styles.contentHeader}>
                <Text style={styles.contentTitle}>Your Favorites</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Favorites')}>
                  <Text style={styles.seeAllText}>See All</Text>
                </TouchableOpacity>
              </View>
              {getFavoriteHymns().map((hymn, index) => (
                <View key={hymn.id}>
                  {renderHymnPreview(hymn, () => navigation.navigate('HymnDetail', { hymn }))}
                  {index < getFavoriteHymns().length - 1 && <View style={styles.separator} />}
                </View>
              ))}
            </View>
          )}

          {/* Most Played */}
          {getMostPlayedHymns().length > 0 && (
            <View style={styles.contentSection}>
              <View style={styles.contentHeader}>
                <Text style={styles.contentTitle}>Most Played</Text>
                <TouchableOpacity onPress={() => navigation.navigate('AudioHymns')}>
                  <Text style={styles.seeAllText}>See All</Text>
                </TouchableOpacity>
              </View>
              {getMostPlayedHymns().map((hymn, index) => (
                <View key={hymn.id}>
                  {renderHymnPreview(hymn, () => navigation.navigate('HymnDetail', { hymn }))}
                  {index < getMostPlayedHymns().length - 1 && <View style={styles.separator} />}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Collections */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Browse Collections</Text>
          <View style={styles.collections}>
            {renderCollectionCard(
              'LIS Hymns',
              'Lives in Song',
              'book',
              stats.lisHymns,
              () => navigation.navigate('Collection', { collection: 'LIS' }),
              '#4CAF50'
            )}
            {renderCollectionCard(
              'TAB Hymns',
              'The Ancient Book',
              'auto-stories',
              stats.tabHymns,
              () => navigation.navigate('Collection', { collection: 'TAB' }),
              '#2196F3'
            )}
            {renderCollectionCard(
              'All Hymns',
              'Complete collection',
              'library-music',
              stats.totalHymns,
              () => navigation.navigate('AllHymns'),
              theme.colors.primary
            )}
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {stats.totalHymns} hymns • {stats.audioHymns} with audio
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
  welcomeHeader: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 30,
    alignItems: 'center',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: theme.colors.white,
    opacity: 0.9,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
  },
  quickActions: {
    gap: 12,
  },
  quickAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  quickActionContent: {
    flex: 1,
  },
  quickActionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  quickActionSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  contentSection: {
    marginBottom: 24,
  },
  contentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  contentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  seeAllText: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '500',
  },
  hymnPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  hymnPreviewContent: {
    flex: 1,
  },
  hymnPreviewNumber: {
    fontSize: 12,
    color: theme.colors.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  hymnPreviewTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.text,
    marginBottom: 2,
  },
  hymnPreviewCollection: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  separator: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 8,
  },
  collections: {
    gap: 12,
  },
  collectionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    borderLeftWidth: 4,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  collectionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  collectionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  collectionText: {
    flex: 1,
  },
  collectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  collectionSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  collectionCount: {
    alignItems: 'center',
  },
  collectionCountText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  footerText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default NewHomeScreen;
