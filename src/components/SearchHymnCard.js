import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';

const SearchHymnCard = ({ hymn, onPress }) => {
  const getCollectionColor = (collection) => {
    switch (collection) {
      case 'LIS':
        return '#4CAF50'; // Green
      case 'TAB':
        return '#FF9800'; // Orange
      case 'Others':
        return '#9C27B0'; // Purple
      default:
        return theme.colors.primary;
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={styles.number}>#{hymn.number}</Text>
            <Text style={styles.title}>{hymn.title}</Text>
          </View>
          <View style={styles.collectionContainer}>
            <View 
              style={[
                styles.collectionBadge, 
                { backgroundColor: getCollectionColor(hymn.collection) }
              ]}
            >
              <Text style={styles.collectionText}>{hymn.collection}</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.metaContainer}>
          <Text style={styles.author}>by {hymn.author}</Text>
          {hymn.hasAudio && (
            <View style={styles.audioIndicator}>
              <MaterialIcons name="music-note" size={16} color={theme.colors.primary} />
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.cardBackground,
    borderRadius: theme.borderRadius.md,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleContainer: {
    flex: 1,
    marginRight: 12,
  },
  number: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.primary,
    marginBottom: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    lineHeight: 22,
  },
  collectionContainer: {
    alignItems: 'flex-end',
  },
  collectionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  collectionText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.white,
  },
  metaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  author: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  audioIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default SearchHymnCard;
