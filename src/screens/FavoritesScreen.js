import React, { useState, useEffect } from 'react';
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

const FavoritesScreen = ({ navigation }) => {
  const { 
    hymns, 
    favorites, 
    isLoading,
  } = useHymns();
  
  const [refreshing, setRefreshing] = useState(false);
  const [favoriteHymns, setFavoriteHymns] = useState([]);

  useEffect(() => {
    loadFavorites();
  }, [favorites, hymns]);

  const loadFavorites = () => {
    // Get hymns that are in favorites array
    const favoriteHymnsList = hymns.filter(hymn => favorites.includes(hymn.id));
    setFavoriteHymns(favoriteHymnsList);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    loadFavorites();
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const renderFavoriteHymn = ({ item }) => (
    <HymnCard
      hymn={item}
      onPress={() => {
        navigation.navigate('HymnDetail', { hymn: item });
      }}
    />
  );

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
        keyExtractor={(item) => item.id.toString()}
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
