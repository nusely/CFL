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
  ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymns } from '../context/SimpleHymnContext';
import { useAuth } from '../context/AuthContext';
import { useServices } from '../context/ServicesContext';
import { theme } from '../styles/theme';
import RandomHymnCard from '../components/RandomHymnCard';
import FeaturedHymnsCarousel from '../components/FeaturedHymnsCarousel';
import AnnouncementsBanner from '../components/AnnouncementsBanner';
import OfflineStatusBar from '../components/OfflineStatusBar';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation, route }) => {
  const { 
    hymns, 
    favorites, 
    recent, 
    isLoading,
    refreshHymns
  } = useHymns();
  
  const { user } = useAuth();
  const { getCollections, getCollectionColor, getAnnouncements } = useServices();
  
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
    // Use hymns from Supabase (context) instead of local JSON
    const lisHymns = hymns.filter(h => h.collection === 'LIS');
    const tabHymns = hymns.filter(h => h.collection === 'TAB');
    const hymnBHymns = hymns.filter(h => h.collection === 'HYMN B' || h.collection === 'HYMN_B');
    const othersHymns = hymns.filter(h => h.collection === 'OTHERS' || h.collection === 'Others');
    const audioHymns = hymns.filter(hymn => hymn.hasAudio || hymn.has_audio);
    
    console.log('📊 Stats calculated from Supabase data:', {
      total: hymns.length,
      lis: lisHymns.length,
      tab: tabHymns.length,
      hymnB: hymnBHymns.length,
      others: othersHymns.length,
      audio: audioHymns.length
    });
    
    setStats({
      totalHymns: hymns.length,
      lisHymns: lisHymns.length,
      tabHymns: tabHymns.length,
      hymnBHymns: hymnBHymns.length,
      othersHymns: othersHymns.length,
      audioHymns: audioHymns.length,
      favoritesCount: favorites.length,
      recentCount: recent.length,
    });
  }, [hymns, favorites, recent]);

  // Removed automatic sync - it causes too many issues
  // Users can manually sync from Settings if needed

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshHymns();
      console.log('✅ Hymns refreshed from Supabase');
    } catch (error) {
      console.error('❌ Error refreshing hymns:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Get recent hymns (limit to 3)
  const getRecentHymns = () => {
    return recent.slice(0, 3).map(id => hymns.find(hymn => hymn.id === id)).filter(Boolean);
  };

  // Get favorite hymns (limit to 3)
  const getFavoriteHymns = () => {
    return favorites.slice(0, 3).map(id => hymns.find(hymn => hymn.id === id)).filter(Boolean);
  };

  // Get popular hymns (limit to 3)
  const getPopularHymns = () => {
    // Return hymns that are commonly used in worship
    // This could be based on themes like 'Worship', 'Praise', 'Thanksgiving'
    return hymns.filter(hymn => 
      hymn.themes && hymn.themes.some(theme => 
        ['Worship', 'Praise', 'Thanksgiving', 'Love'].includes(theme)
      )
    ).slice(0, 3);
  };

  // Get recommended hymns (random mix of LIS and TAB)
  const getRecommendedHymns = () => {
    const lisHymns = hymns.filter(hymn => hymn.collection === 'LIS');
    const tabHymns = hymns.filter(hymn => hymn.collection === 'TAB');
    const allHymns = [...lisHymns, ...tabHymns];
    
    // Shuffle and take 4 random hymns
    const shuffled = allHymns.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 4);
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
          <MaterialIcons name={icon} size={20} color={color} />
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" translucent={false} />
      <OfflineStatusBar onPress={() => navigation.navigate('OfflineSettings')} />
      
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
        {/* Announcements Banner */}
        {user && (
          <AnnouncementsBanner 
            onAnnouncementPress={(announcement) => {
              // Handle announcement action (could navigate to hymn, etc.)
              console.log('Announcement pressed:', announcement);
            }}
          />
        )}
        
        {/* Welcome Header */}
        <ImageBackground 
          source={require('../../assets/images/cfl-hymn-image.jpg')}
          style={styles.welcomeHeader}
          imageStyle={styles.welcomeHeaderImage}
        >
          <View style={styles.welcomeOverlay}>
            <View style={styles.headerTop}>
              <View style={styles.welcomeSection}>
                <Text style={styles.welcomeTitle}>
                  Welcome to CFL Hymnal{user?.user_metadata?.first_name ? ` ${user.user_metadata.first_name}` : ''}
                </Text>
                <Text style={styles.welcomeSubtitle}>Songs of Faith & Worship</Text>
              </View>
              {user && (
                <View style={styles.userIndicator}>
                  <MaterialIcons name="account-circle" size={24} color={theme.colors.white} />
                  <Text style={styles.userName}>
                    {user.user_metadata?.first_name ? 
                      (user.user_metadata.first_name.length > 6 ? 
                        user.user_metadata.first_name.substring(0, 6) + '...' : 
                        user.user_metadata.first_name
                      ) : 
                      (user.email ? user.email.substring(0, 6) + '...' : 'User')
                    }
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{stats.totalHymns}</Text>
                <Text style={styles.statLabel}>Total Hymns</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{stats.favoritesCount}</Text>
                <Text style={styles.statLabel}>Favorites</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{stats.recentCount}</Text>
                <Text style={styles.statLabel}>Recent</Text>
              </View>
            </View>
          </View>
        </ImageBackground>

        {/* Featured Hymns Carousel - Shows Hymn of the Day & Featured Hymns */}
        {user && (
          <FeaturedHymnsCarousel
            hymns={hymns}
            onHymnPress={(hymn) => navigation.navigate('HymnDetail', { hymn })}
          />
        )}

        {/* Collections */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Browse Collections</Text>
          <View style={styles.collections}>
             {renderCollectionCard(
               'LIS Hymns',
               'Lamb\'s Inspiring Hymns',
               'book',
               stats.lisHymns,
               () => navigation.navigate('LISHymns'),
               getCollectionColor('LIS')
             )}
             {renderCollectionCard(
               'TAB Hymns',
               'Tabernacle',
               'auto-stories',
               stats.tabHymns,
               () => navigation.navigate('TABHymns'),
               getCollectionColor('TAB')
             )}
             {renderCollectionCard(
               'Hymn B',
               'Hymn B Collection',
               'library-books',
               stats.hymnBHymns,
               () => navigation.navigate('HymnBCollection'),
               getCollectionColor('HYMN B')
             )}
             {renderCollectionCard(
               'Audio Hymns',
               `${stats.audioHymns} hymns with audio`,
               'music-note',
               stats.audioHymns,
               () => navigation.navigate('SpotifyAudioHymns'),
               '#FF6B6B'
             )}
             {renderCollectionCard(
               'Other Hymns',
               'Additional hymns',
               'library-music',
               stats.othersHymns,
               () => navigation.navigate('OthersCollection'),
               '#FF9800'
             )}
          </View>
        </View>

        {/* Hymn Recommendations - Only for logged-in users */}
        {user && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Hymn Recommendations</Text>
            {getRecommendedHymns().length > 0 && (
              <View style={styles.contentSection}>
                {getRecommendedHymns().map((hymn, index) => (
                  <View key={hymn.id}>
                    {renderHymnPreview(hymn, () => navigation.navigate('HymnDetail', { hymn }))}
                    {index < getRecommendedHymns().length - 1 && <View style={styles.separator} />}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}



        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {user ? (
              `${stats.totalHymns} hymns • ${stats.audioHymns} with audio`
            ) : (
              `${stats.totalHymns} free hymns • Sign up for full access`
            )}
          </Text>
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
  welcomeHeader: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  welcomeHeaderImage: {
    borderRadius: 12,
  },
  welcomeOverlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 20,
    paddingVertical: 30,
    alignItems: 'center',
    width: '100%',
    borderRadius: 12,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 16,
  },
  welcomeSection: {
    flex: 1,
    marginRight: 12,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.white,
    lineHeight: 28,
    marginBottom: 4,
  },
  userIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    minWidth: 60,
  },
  userName: {
    fontSize: 11,
    color: theme.colors.white,
    marginLeft: 4,
    fontWeight: '600',
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: theme.colors.white,
    opacity: 0.9,
    lineHeight: 18,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.white,
    opacity: 0.8,
    marginTop: 4,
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
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  collectionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  collectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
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

export default HomeScreen;
