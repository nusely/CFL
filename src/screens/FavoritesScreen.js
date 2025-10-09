import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymns } from '../context/SimpleHymnContext';
import { theme } from '../styles/theme';
import HymnCard from '../components/HymnCard';
import SectionHeader from '../components/SectionHeader';

const ITEM_HEIGHT = 240;

const FavoritesScreen = ({ navigation }) => {
  const { 
    hymns, 
    favorites, 
    isLoading,
  } = useHymns();
  
  const [refreshing, setRefreshing] = useState(false);

  // Memoize favorite hymns list
  const favoriteHymns = useMemo(() => {
    return hymns.filter(hymn => favorites.includes(hymn.id));
  }, [favorites, hymns]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  const renderFavoriteHymn = useCallback(({ item }) => (
    <HymnCard
      hymn={item}
      onPress={() => {
        navigation.navigate('HymnDetail', { hymn: item });
      }}
    />
  ), [navigation]);

  const getItemLayout = useCallback((data, index) => ({
    length: ITEM_HEIGHT,
    offset: ITEM_HEIGHT * index,
    index,
  }), []);

  const keyExtractor = useCallback((item) => item.id.toString(), []);

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="favorite-border" size={64} color={theme.colors.textSecondary} />
      <Text style={styles.emptyStateTitle}>No Favorite Hymns</Text>
      <Text style={styles.emptyStateSubtitle}>
        Start adding hymns to your favorites by tapping the heart icon
      </Text>
    </View>
  );

  const renderHeader = () => (
    <SectionHeader 
      title="Favorite Hymns" 
      subtitle={`${favoriteHymns.length} hymns`}
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      
      <FlatList
        data={favoriteHymns}
        renderItem={renderFavoriteHymn}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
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
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default FavoritesScreen;
