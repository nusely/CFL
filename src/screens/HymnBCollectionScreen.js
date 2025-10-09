import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useHymns } from '../context/SimpleHymnContext';
import { theme } from '../styles/theme';
import HymnCard from '../components/HymnCard';
import LoadingSpinner from '../components/LoadingSpinner';
import FadeInView from '../components/FadeInView';

const ITEM_HEIGHT = 240;

const HymnBCollectionScreen = ({ navigation }) => {
  const { hymns, isLoading, refreshHymns } = useHymns();
  const [refreshing, setRefreshing] = useState(false);

  // Filter and sort hymns for HYMN B collection
  const hymnBHymns = useMemo(() => {
    return hymns
      .filter(hymn => hymn.collection === 'HYMN B' || hymn.collection === 'HYMN_B')
      .sort((a, b) => {
        const numA = parseInt(a.number) || 0;
        const numB = parseInt(b.number) || 0;
        return numA - numB;
      });
  }, [hymns]);

  const handleRefresh = useCallback(async () => {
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
    <FadeInView>
      <HymnCard
        hymn={item}
        onPress={() => navigation.navigate('HymnDetail', { hymn: item })}
      />
    </FadeInView>
  ), [navigation]);

  const getItemLayout = useCallback((data, index) => ({
    length: ITEM_HEIGHT,
    offset: ITEM_HEIGHT * index,
    index,
  }), []);

  const keyExtractor = useCallback((item) => item.id.toString(), []);

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="music-off" size={64} color={theme.colors.textSecondary} />
      <Text style={styles.emptyTitle}>No Hymn B Available</Text>
      <Text style={styles.emptySubtitle}>
        Check back later for the Hymn B collection
      </Text>
    </View>
  );

  if (isLoading && hymnBHymns.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
        <View style={styles.loadingContainer}>
          <LoadingSpinner size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading Hymn B...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialIcons name="arrow-back" size={24} color={theme.colors.white} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Hymn B</Text>
          <Text style={styles.headerSubtitle}>{hymnBHymns.length} hymns</Text>
        </View>
      </View>

      {/* Hymns List */}
      <FlatList
        data={hymnBHymns}
        renderItem={renderHymn}
        keyExtractor={keyExtractor}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[
          styles.listContainer,
          hymnBHymns.length === 0 && styles.emptyListContainer
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        ListEmptyComponent={renderEmptyState}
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
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    ...theme.shadows.md,
  },
  backButton: {
    marginRight: theme.spacing.md,
    padding: theme.spacing.xs,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    ...theme.typography.styles.heading3,
    color: theme.colors.white,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.white,
    opacity: 0.8,
    marginTop: theme.spacing.xs,
  },
  listContainer: {
    padding: theme.spacing.md,
  },
  emptyListContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  row: {
    justifyContent: 'space-between',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  emptyTitle: {
    ...theme.typography.styles.heading4,
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: theme.spacing.md,
  },
  emptySubtitle: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.sm,
    lineHeight: 22,
  },
});

export default HymnBCollectionScreen;
