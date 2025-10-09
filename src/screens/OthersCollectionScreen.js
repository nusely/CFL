import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymns } from '../context/SimpleHymnContext';
import { theme } from '../styles/theme';
import HymnCard from '../components/HymnCard';

const ITEM_HEIGHT = 240;

const OthersCollectionScreen = ({ navigation }) => {
  const { hymns, favorites, isLoading, refreshHymns } = useHymns();
  const [refreshing, setRefreshing] = useState(false);

  // Filter and sort hymns for OTHERS collection
  const othersHymns = useMemo(() => {
    return hymns
      .filter(hymn => hymn.collection === 'OTHERS' || hymn.collection === 'Others')
      .sort((a, b) => {
        const numA = parseInt(a.number) || 0;
        const numB = parseInt(b.number) || 0;
        return numA - numB;
      });
  }, [hymns]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshHymns();
    } catch (error) {
      console.error('Failed to refresh hymns:', error);
    } finally {
      setRefreshing(false);
    }
  }, [refreshHymns]);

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
          <MaterialIcons name="library-music" size={32} color="#FF9800" />
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Other Hymns</Text>
            <Text style={styles.headerSubtitle}>Additional Hymns</Text>
          </View>
        </View>
        <Text style={styles.headerCount}>{othersHymns.length} hymns</Text>
      </View>
    </ImageBackground>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="library-music" size={60} color={theme.colors.textSecondary} />
      <Text style={styles.emptyStateTitle}>No Other Hymns Found</Text>
      <Text style={styles.emptyStateSubtitle}>Other hymns will appear here</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor="rgb(231, 199, 19)" barStyle="light-content" translucent={false} />
      
      <FlatList
        data={othersHymns}
        renderItem={renderHymn}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#FF9800']}
            tintColor="#FF9800"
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
  header: {
    height: 120,
    justifyContent: 'flex-end',
  },
  headerImage: {
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerOverlay: {
    backgroundColor: 'rgba(231, 199, 19, 0.8)',  // rgb(231, 199, 19) with 80% opacity (OTHERS yellow-orange)
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerText: {
    marginLeft: 12,
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  headerCount: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.8,
    textAlign: 'right',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default OthersCollectionScreen;
