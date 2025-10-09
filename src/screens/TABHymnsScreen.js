import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymns } from '../context/SimpleHymnContext';
import { theme } from '../styles/theme';
import HymnCard from '../components/HymnCard';
// Data now comes from Supabase via useHymns() context

const ITEM_HEIGHT = 240;

const TABHymnsScreen = ({ navigation }) => {
  const { hymns: allHymns, favorites, isLoading } = useHymns();
  const [refreshing, setRefreshing] = useState(false);

  // Memoize filtered hymns and sort by number
  const hymns = useMemo(() => {
    return allHymns
      .filter(h => h.collection === 'TAB')
      .sort((a, b) => {
        const numA = parseInt(a.number) || 0;
        const numB = parseInt(b.number) || 0;
        return numA - numB;
      });
  }, [allHymns]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  const renderHymn = useCallback(({ item }) => (
    <HymnCard
      hymn={item}
      onPress={() => navigation.navigate('HymnDetail', { hymn: item })}
      isFavorite={favorites.includes(item.id)}
    />
  ), [navigation, favorites]);

  const getItemLayout = useCallback((data, index) => ({
    length: ITEM_HEIGHT,
    offset: ITEM_HEIGHT * index,
    index,
  }), []);

  const keyExtractor = useCallback((item) => item.id.toString(), []);

  const renderHeader = () => (
    <ImageBackground 
      source={require('../../assets/images/cfl-hymn-image.jpg')}
      style={styles.header}
      imageStyle={styles.headerImage}
    >
      <View style={styles.headerOverlay}>
        <View style={styles.headerContent}>
          <MaterialIcons name="auto-stories" size={32} color="#2196F3" />
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>TAB Hymns</Text>
            <Text style={styles.headerSubtitle}>Tabernacle</Text>
          </View>
        </View>
        <Text style={styles.headerCount}>{hymns.length} hymns</Text>
      </View>
    </ImageBackground>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="library-music" size={60} color={theme.colors.textSecondary} />
      <Text style={styles.emptyStateTitle}>No TAB Hymns Found</Text>
      <Text style={styles.emptyStateSubtitle}>TAB hymns will appear here</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor="#2196F3" barStyle="light-content" translucent={false} />
      
      <FlatList
        data={hymns}
        renderItem={renderHymn}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2196F3']}
            tintColor="#2196F3"
          />
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={50}
        initialNumToRender={10}
        windowSize={5}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContainer: {
    padding: 16,
    flexGrow: 1,
  },
  header: {
    height: 160,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  headerImage: {
    borderRadius: 12,
  },
  headerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 20,
    paddingVertical: 24,
    justifyContent: 'center',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerText: {
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: theme.colors.white,
    opacity: 0.9,
  },
  headerCount: {
    fontSize: 14,
    color: theme.colors.white,
    opacity: 0.8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default TABHymnsScreen;
