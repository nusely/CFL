import React, { useState, useEffect } from 'react';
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

const LISHymnsScreen = ({ navigation }) => {
  const { hymns: allHymns, favorites, recent, isLoading } = useHymns();
  const [refreshing, setRefreshing] = useState(false);
  const [hymns, setHymns] = useState([]);

  useEffect(() => {
    loadHymns();
  }, [allHymns]);

  const loadHymns = () => {
    // Filter LIS hymns from Supabase data
    const lisHymns = allHymns.filter(h => h.collection === 'LIS');
    setHymns(lisHymns);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    loadHymns();
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const renderHymn = ({ item }) => (
    <HymnCard
      hymn={item}
      onPress={() => navigation.navigate('HymnDetail', { hymn: item })}
      isFavorite={favorites.includes(item.id)}
    />
  );

  const renderHeader = () => (
    <ImageBackground 
      source={require('../../assets/images/cfl-hymn-image.jpg')}
      style={styles.header}
      imageStyle={styles.headerImage}
    >
      <View style={styles.headerOverlay}>
        <View style={styles.headerContent}>
          <MaterialIcons name="book" size={32} color="#4CAF50" />
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>LIS Hymns</Text>
            <Text style={styles.headerSubtitle}>Lamb's Inspiring Hymns</Text>
          </View>
        </View>
        <Text style={styles.headerCount}>{hymns.length} hymns</Text>
      </View>
    </ImageBackground>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="library-music" size={60} color={theme.colors.textSecondary} />
      <Text style={styles.emptyStateTitle}>No LIS Hymns Found</Text>
      <Text style={styles.emptyStateSubtitle}>LIS hymns will appear here</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor="#10B981" barStyle="light-content" translucent={false} />
      
      <FlatList
        data={hymns}
        renderItem={renderHymn}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#4CAF50']}
            tintColor="#4CAF50"
          />
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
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
    backgroundColor: 'rgba(16, 185, 129, 0.8)',  // #10B981 with 80% opacity (LIS green)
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

export default LISHymnsScreen;
