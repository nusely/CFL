import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';
import { supabase } from '../config/supabase';
import FadeInView from './FadeInView';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;

const FeaturedHymnsCarousel = ({ hymns, onHymnPress }) => {
  const [featuredHymns, setFeaturedHymns] = useState([]);
  const [hymnOfTheDay, setHymnOfTheDay] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    loadFeaturedContent();
  }, [hymns]);

  const loadFeaturedContent = async () => {
    try {
      setIsLoading(true);
      
      // Fetch scheduled hymn of the day
      const today = new Date().toISOString().split('T')[0];
      console.log('📅 Fetching Hymn of the Day for:', today);
      
      const { data: scheduledHymn, error: scheduleError } = await supabase
        .from('hymn_schedule')
        .select('hymn_id, scheduled_date')
        .eq('scheduled_date', today)
        .maybeSingle();

      console.log('📅 Scheduled hymn result:', { scheduledHymn, scheduleError });

      if (!scheduleError && scheduledHymn?.hymn_id) {
        // Fetch the actual hymn details
        const { data: hymnData, error: hymnError } = await supabase
          .from('hymns')
          .select('id, title, number, collection, author, themes, has_audio')
          .eq('id', scheduledHymn.hymn_id)
          .single();

        console.log('📅 Hymn data result:', { hymnData, hymnError });

        if (!hymnError && hymnData) {
          const hymnOfDayData = {
            ...hymnData,
            isScheduled: true,
            type: 'hymn_of_day'
          };
          setHymnOfTheDay(hymnOfDayData);
          console.log('✅ Hymn of the Day set:', hymnData.title);
        }
      } else {
        console.log('⚠️ No scheduled hymn found for today');
      }

      // Fetch featured hymns (limit to 1)
      const { data: featured, error: featuredError } = await supabase
        .from('hymns')
        .select('id, title, number, collection, author, themes, has_audio')
        .eq('featured', true)
        .order('updated_at', { ascending: false })
        .limit(1);

      console.log('⭐ Featured hymns result:', { featured, featuredError });

      if (!featuredError && featured && featured.length > 0) {
        setFeaturedHymns(featured.map(hymn => ({
          ...hymn,
          type: 'featured'
        })));
        console.log('✅ Featured hymn set:', featured[0].title);
      }

      console.log('✨ Featured content loaded:', {
        hymnOfTheDay: hymnOfTheDay?.title || 'None',
        featuredCount: featured?.length || 0,
        allContent: allFeaturedContent.length
      });

    } catch (error) {
      console.error('❌ Error loading featured content:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Combine hymn of the day and featured hymns
  const allFeaturedContent = [
    ...(hymnOfTheDay ? [hymnOfTheDay] : []),
    ...featuredHymns
  ];

  const handleScroll = (event) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const cardWidth = CARD_WIDTH + theme.spacing.md;
    const index = Math.round(contentOffsetX / cardWidth);
    setCurrentIndex(index);
  };

  const scrollToIndex = (index) => {
    const scrollDistance = index * (CARD_WIDTH + theme.spacing.md);
    scrollViewRef.current?.scrollTo({
      x: scrollDistance,
      animated: true,
    });
    setCurrentIndex(index);
  };

  // Auto-scroll functionality
  useEffect(() => {
    if (allFeaturedContent.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % allFeaturedContent.length;
        scrollToIndex(nextIndex);
        return nextIndex;
      });
    }, 4000); // Auto-scroll every 4 seconds

    return () => clearInterval(interval);
  }, [allFeaturedContent.length]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading featured hymns...</Text>
      </View>
    );
  }

  if (allFeaturedContent.length === 0) {
    return null;
  }

  return (
    <FadeInView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Featured</Text>
        <View style={styles.indicatorContainer}>
          {allFeaturedContent.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => scrollToIndex(index)}
              style={[
                styles.indicator,
                currentIndex === index && styles.activeIndicator
              ]}
            />
          ))}
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        snapToInterval={CARD_WIDTH + theme.spacing.md}
        decelerationRate="fast"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingRight: theme.spacing.md, // Ensure last card has proper spacing
          }
        ]}
        bounces={false}
        scrollsToTop={false}
        removeClippedSubviews={false}
        centerContent={false}
      >
        {allFeaturedContent.map((hymn, index) => (
          <TouchableOpacity
            key={`${hymn.type}-${hymn.id}`}
            style={styles.card}
            onPress={() => onHymnPress(hymn)}
            activeOpacity={0.9}
          >
            <View style={styles.cardContent}>
              {/* Badge */}
              <View style={[
                styles.badge,
                hymn.type === 'hymn_of_day' 
                  ? styles.hymnOfDayBadge 
                  : styles.featuredBadge
              ]}>
                <MaterialIcons 
                  name={hymn.type === 'hymn_of_day' ? 'wb-sunny' : 'star'} 
                  size={16} 
                  color="#FFFFFF" 
                />
                <Text style={styles.badgeText}>
                  {hymn.type === 'hymn_of_day' ? 'Hymn of the Day' : 'Featured'}
                </Text>
              </View>

              {/* Hymn Number */}
              <View style={styles.hymnNumber}>
                <Text style={styles.hymnNumberText}>
                  {hymn.collection} #{hymn.number}
                </Text>
              </View>

              {/* Title */}
              <Text style={styles.hymnTitle} numberOfLines={2}>
                {hymn.title}
              </Text>

              {/* Author */}
              {hymn.author && (
                <Text style={styles.hymnAuthor} numberOfLines={1}>
                  by {hymn.author}
                </Text>
              )}

              {/* Themes */}
              {hymn.themes && hymn.themes.length > 0 && (
                <View style={styles.themesContainer}>
                  {hymn.themes.slice(0, 3).map((theme, themeIndex) => (
                    <View key={themeIndex} style={styles.themeTag}>
                      <Text style={styles.themeText}>
                        {typeof theme === 'string' ? theme : theme.name || theme}
                      </Text>
                    </View>
                  ))}
                  {hymn.themes.length > 3 && (
                    <Text style={styles.moreThemes}>
                      +{hymn.themes.length - 3}
                    </Text>
                  )}
                </View>
              )}

              {/* Audio indicator */}
              {hymn.has_audio && (
                <View style={styles.audioIndicator}>
                  <MaterialIcons name="headphones" size={16} color={theme.colors.primary} />
                  <Text style={styles.audioText}>Audio Available</Text>
                </View>
              )}
            </View>

            {/* Play button */}
            <View style={styles.playButton}>
              <MaterialIcons 
                name="play-arrow" 
                size={32} 
                color={theme.colors.primary} 
              />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </FadeInView>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  title: {
    ...theme.typography.styles.heading4,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.bold,
  },
  indicatorContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.lightGray,
  },
  activeIndicator: {
    backgroundColor: theme.colors.primary,
    width: 24,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.md,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    ...theme.shadows.xl,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    marginRight: theme.spacing.md,
    // Ensure proper positioning
    alignSelf: 'stretch',
    minHeight: 140,
  },
  cardContent: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
  },
  hymnOfDayBadge: {
    backgroundColor: '#FF6B35',
  },
  featuredBadge: {
    backgroundColor: theme.colors.primary,
  },
  badgeText: {
    ...theme.typography.styles.caption,
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeights.bold,
    marginLeft: 4,
  },
  hymnNumber: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.primary + '20',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.sm,
  },
  hymnNumberText: {
    ...theme.typography.styles.caption,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeights.bold,
  },
  hymnTitle: {
    ...theme.typography.styles.heading3,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    fontWeight: theme.typography.fontWeights.bold,
  },
  hymnAuthor: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  themesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  themeTag: {
    backgroundColor: theme.colors.lightGray,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  themeText: {
    ...theme.typography.styles.caption,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.medium,
  },
  moreThemes: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
  },
  audioIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  audioText: {
    ...theme.typography.styles.caption,
    color: theme.colors.primary,
    marginLeft: 4,
    fontWeight: theme.typography.fontWeights.medium,
  },
  playButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    padding: theme.spacing.xl,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.md,
  },
  loadingText: {
    ...theme.typography.styles.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
  },
});

export default FeaturedHymnsCarousel;

