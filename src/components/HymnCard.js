import React, { memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';

const { width } = Dimensions.get('window');

const HymnCard = ({ hymn, onPress, isFavorite = false, showAudioIndicator = false, isCurrentlyPlaying = false }) => {
  const getCategoryColor = (collection) => {
    switch (collection) {
      case 'LIS':
        return '#4CAF50'; // Green for LIS
      case 'TAB':
        return '#2196F3'; // Blue for TAB
      case 'HYMN B':
      case 'HYMN_B':
        return '#9C27B0'; // Purple for HYMN B
      case 'OTHERS':
      case 'Others':
        return '#FF9800'; // Orange for Others
      default:
        return theme.colors.gray;
    }
  };

  const getCategoryIcon = (collection) => {
    switch (collection) {
      case 'LIS':
        return 'book';
      case 'TAB':
        return 'auto-stories';
      case 'HYMN B':
      case 'HYMN_B':
        return 'library-books';
      case 'OTHERS':
      case 'Others':
        return 'library-music';
      default:
        return 'library-music';
    }
  };

  const getThemeColor = (themeName) => {
    switch (themeName.toLowerCase()) {
      case 'trouble':
        return '#7F8C8D'; // Dark gray
      case 'pain':
        return '#8B0000'; // Dark red
      case 'repentance':
        return '#4A4A4A'; // Dark gray
      case 'healing':
        return '#96CEB4'; // Mint green
      case 'atonement':
        return '#FF6B6B'; // Coral red
      case 'forgiveness':
        return '#DDA0DD'; // Plum
      case 'hope':
        return '#4ECDC4'; // Teal
      case 'faith':
        return '#3F51B5'; // Indigo
      case 'guidance':
        return '#607D8B'; // Blue gray
      case 'worship':
        return '#9C27B0'; // Purple
      case 'praise':
        return '#FF5722'; // Deep orange
      case 'thanksgiving':
        return '#FF9800'; // Orange
      case 'love':
        return '#E91E63'; // Pink
      case 'protection':
        return '#45B7D1'; // Sky blue
      case 'deliverance':
        return '#795548'; // Brown
      case 'victory':
        return '#4CAF50'; // Green
      case 'joy':
        return '#FFD700'; // Gold
      default:
        return theme.colors.primary;
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={styles.number}>#{hymn.number}</Text>
            <Text style={styles.title} numberOfLines={2}>
              {hymn.title}
            </Text>
          </View>
          <View style={styles.icons}>
            {isFavorite && (
              <MaterialIcons name="favorite" size={20} color={theme.colors.primary} />
            )}
            {showAudioIndicator && hymn.hasAudio && (
              <MaterialIcons 
                name={isCurrentlyPlaying ? "pause-circle-filled" : "play-circle-filled"} 
                size={20} 
                color={isCurrentlyPlaying ? theme.colors.primary : theme.colors.accent} 
              />
            )}
            {!showAudioIndicator && hymn.hasAudio && (
              <MaterialIcons name="music-note" size={20} color={theme.colors.accent} />
            )}
          </View>
        </View>

        {/* Category and Author */}
        <View style={styles.metaContainer}>
          <View style={styles.categoryContainer}>
            <View 
              style={[
                styles.categoryBadge, 
                { backgroundColor: getCategoryColor(hymn.collection) }
              ]}
            >
              <Text style={styles.categoryText}>{hymn.collection}</Text>
            </View>
            <Text style={styles.author}>{hymn.author}</Text>
          </View>
        </View>

        {/* First verse preview */}
        {hymn.verses && hymn.verses.length > 0 && (
          <View style={styles.versePreview}>
            <Text style={styles.verseText} numberOfLines={3}>
              {hymn.verses[0].text}
            </Text>
          </View>
        )}

        {/* Tags - Show up to 2 themes */}
        <View style={styles.tagsContainer}>
          {hymn.themes && hymn.themes.slice(0, 2).map((theme, index) => (
            <View key={`theme-${hymn.id}-${index}`} style={styles.tag}>
              <MaterialIcons name="label" size={14} color={getThemeColor(theme)} />
              <Text style={[styles.tagText, { color: getThemeColor(theme) }]}>
                {theme}
              </Text>
            </View>
          ))}
          {hymn.scripture && (
            <View style={styles.tag}>
              <MaterialIcons name="book" size={14} color={theme.colors.accent} />
              <Text style={[styles.tagText, { color: theme.colors.accent }]}>
                {hymn.scripture}
              </Text>
            </View>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.verseCount}>
            {hymn.verses ? hymn.verses.length : 0} verses
            {hymn.chorus && (hymn.collection === 'TAB' ? ' + GBUGBƆGADZI' : ' + chorus')}
          </Text>
          <MaterialIcons name="chevron-right" size={20} color={theme.colors.textSecondary} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flex: 1,
    marginRight: 12,
  },
  number: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    lineHeight: 24,
  },
  icons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaContainer: {
    marginBottom: 12,
  },
  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.sm,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  author: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  versePreview: {
    marginBottom: 12,
  },
  verseText: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: theme.colors.lightGray,
    borderRadius: theme.borderRadius.sm,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  verseCount: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
});

export default memo(HymnCard);
