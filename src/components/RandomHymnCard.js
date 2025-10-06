import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';
import FadeInView from './FadeInView';
import HymnOfTheDayService from '../services/HymnOfTheDayService';

const RandomHymnCard = ({ 
  hymns, 
  onHymnPress, 
  title = "Random Hymn",
  showShuffleButton = true,
  type = 'random' // 'random', 'hymnOfTheDay'
}) => {
  const [currentHymn, setCurrentHymn] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isHymnOfTheDay, setIsHymnOfTheDay] = useState(false);
  const [spinValue] = useState(new Animated.Value(0));

  // Get initial hymn
  React.useEffect(() => {
    loadInitialHymn();
  }, [hymns]);

  const loadInitialHymn = async () => {
    if (!hymns || hymns.length === 0) return;
    
    try {
      setIsLoading(true);
      let hymn;
      
      if (type === 'hymnOfTheDay') {
        hymn = await HymnOfTheDayService.getHymnOfTheDay(hymns);
        setIsHymnOfTheDay(true);
      } else {
        hymn = HymnOfTheDayService.getRandomHymn(hymns);
        setIsHymnOfTheDay(false);
      }
      
      setCurrentHymn(hymn);
    } catch (error) {
      console.error('Error loading initial hymn:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShuffle = async () => {
    if (!hymns || hymns.length === 0) return;
    
    try {
      setIsLoading(true);
      
      // Animate shuffle button
      const spinAnimation = Animated.timing(spinValue, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      });
      
      spinAnimation.start(() => {
        spinValue.setValue(0);
      });

      // Get new hymn
      const newHymn = HymnOfTheDayService.getRandomHymn(hymns);
      setCurrentHymn(newHymn);
      setIsHymnOfTheDay(false);
      
    } catch (error) {
      console.error('Error shuffling hymn:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleHymnPress = () => {
    if (currentHymn && onHymnPress) {
      onHymnPress(currentHymn);
    }
  };

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (!currentHymn && !isLoading) {
    return null;
  }

  return (
    <FadeInView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{title}</Text>
          {isHymnOfTheDay && (
            <View style={styles.hymnOfTheDayBadge}>
              <MaterialIcons name="star" size={16} color="#FFFFFF" />
              <Text style={styles.badgeText}>Today</Text>
            </View>
          )}
        </View>
        
        {showShuffleButton && (
          <TouchableOpacity
            style={styles.shuffleButton}
            onPress={handleShuffle}
            disabled={isLoading}
          >
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <MaterialIcons 
                name="shuffle" 
                size={24} 
                color={theme.colors.primary} 
              />
            </Animated.View>
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCard}>
            <MaterialIcons 
              name="music-note" 
              size={32} 
              color={theme.colors.textLight} 
            />
            <Text style={styles.loadingText}>Finding a hymn...</Text>
          </View>
        </View>
      ) : currentHymn ? (
        <TouchableOpacity
          style={styles.hymnCard}
          onPress={handleHymnPress}
          activeOpacity={0.7}
        >
          <View style={styles.hymnContent}>
            <View style={styles.hymnNumber}>
              <Text style={styles.hymnNumberText}>
                {currentHymn.collection} #{currentHymn.number}
              </Text>
            </View>
            
            <Text style={styles.hymnTitle} numberOfLines={2}>
              {currentHymn.title}
            </Text>
            
            {currentHymn.author && (
              <Text style={styles.hymnAuthor} numberOfLines={1}>
                by {currentHymn.author}
              </Text>
            )}
            
            {currentHymn.themes && currentHymn.themes.length > 0 && (
              <View style={styles.themesContainer}>
                {currentHymn.themes.slice(0, 2).map((theme, index) => (
                  <View key={index} style={styles.themeTag}>
                    <Text style={styles.themeText}>{theme}</Text>
                  </View>
                ))}
                {currentHymn.themes.length > 2 && (
                  <Text style={styles.moreThemes}>
                    +{currentHymn.themes.length - 2} more
                  </Text>
                )}
              </View>
            )}
          </View>
          
          <View style={styles.playIcon}>
            <MaterialIcons 
              name="play-arrow" 
              size={24} 
              color={theme.colors.primary} 
            />
          </View>
        </TouchableOpacity>
      ) : null}
    </FadeInView>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    paddingHorizontal: 0,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  title: {
    ...theme.typography.styles.heading4,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.bold,
  },
  hymnOfTheDayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    marginLeft: theme.spacing.sm,
  },
  badgeText: {
    ...theme.typography.styles.caption,
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeights.bold,
    marginLeft: theme.spacing.xs,
  },
  shuffleButton: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    ...theme.shadows.sm,
  },
  loadingContainer: {
    padding: theme.spacing.lg,
    alignItems: 'center',
  },
  loadingCard: {
    alignItems: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.md,
  },
  loadingText: {
    ...theme.typography.styles.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
  },
  hymnCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    ...theme.shadows.lg,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  hymnContent: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  hymnNumber: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.xs,
  },
  hymnNumberText: {
    ...theme.typography.styles.caption,
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeights.bold,
  },
  hymnTitle: {
    ...theme.typography.styles.heading4,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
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
  playIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default RandomHymnCard;
