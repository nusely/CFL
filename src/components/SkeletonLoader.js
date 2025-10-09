import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { theme } from '../styles/theme';

const SkeletonLoader = ({ 
  width = '100%', 
  height = 20, 
  borderRadius = 4,
  style = {} 
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [animatedValue]);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
};

// Skeleton for Hymn Card
export const HymnCardSkeleton = () => (
  <View style={styles.hymnCard}>
    <View style={styles.hymnCardContent}>
      <SkeletonLoader width={40} height={40} borderRadius={8} />
      <View style={styles.hymnCardText}>
        <SkeletonLoader width="60%" height={16} borderRadius={4} style={{ marginBottom: 8 }} />
        <SkeletonLoader width="40%" height={14} borderRadius={4} style={{ marginBottom: 6 }} />
        <SkeletonLoader width="30%" height={12} borderRadius={4} />
      </View>
    </View>
  </View>
);

// Skeleton for List of Hymns
export const HymnListSkeleton = ({ count = 5 }) => (
  <View style={styles.list}>
    {Array.from({ length: count }).map((_, index) => (
      <HymnCardSkeleton key={index} />
    ))}
  </View>
);

// Skeleton for Featured Carousel
export const CarouselSkeleton = () => (
  <View style={styles.carousel}>
    <SkeletonLoader width="100%" height={160} borderRadius={12} />
  </View>
);

// Skeleton for Search Results
export const SearchResultSkeleton = ({ count = 3 }) => (
  <View style={styles.searchResults}>
    {Array.from({ length: count }).map((_, index) => (
      <View key={index} style={styles.searchItem}>
        <SkeletonLoader width={50} height={50} borderRadius={8} />
        <View style={styles.searchItemText}>
          <SkeletonLoader width="70%" height={16} borderRadius={4} style={{ marginBottom: 6 }} />
          <SkeletonLoader width="50%" height={14} borderRadius={4} />
        </View>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: theme.colors.border,
  },
  hymnCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    ...theme.shadows.sm,
  },
  hymnCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hymnCardText: {
    flex: 1,
    marginLeft: 12,
  },
  list: {
    paddingTop: 8,
  },
  carousel: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  searchResults: {
    padding: 16,
  },
  searchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  searchItemText: {
    flex: 1,
    marginLeft: 12,
  },
});

export default SkeletonLoader;


