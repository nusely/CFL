import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Keyboard,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';
import FadeInView from './FadeInView';

const SearchSuggestions = ({
  suggestions = [],
  onSuggestionPress,
  onClearHistory,
  visible = false,
  maxItems = 5,
}) => {
  if (!visible || suggestions.length === 0) return null;

  const handleSuggestionPress = (suggestion) => {
    Keyboard.dismiss();
    onSuggestionPress && onSuggestionPress(suggestion);
  };

  const handleClearHistory = () => {
    onClearHistory && onClearHistory();
  };

  const renderSuggestion = ({ item, index }) => (
    <FadeInView delay={index * 50}>
      <TouchableOpacity
        style={styles.suggestionItem}
        onPress={() => handleSuggestionPress(item)}
        activeOpacity={0.7}
      >
        <MaterialIcons
          name={item.isRecent ? 'history' : 'search'}
          size={20}
          color={theme.colors.textSecondary}
          style={styles.suggestionIcon}
        />
        <Text style={styles.suggestionText} numberOfLines={1}>
          {item.text}
        </Text>
        {item.isRecent && (
          <TouchableOpacity
            onPress={() => handleSuggestionPress(item)}
            style={styles.removeButton}
          >
            <MaterialIcons name="close" size={16} color={theme.colors.textLight} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    </FadeInView>
  );

  const renderHeader = () => {
    const hasRecentSearches = suggestions.some(item => item.isRecent);
    
    if (!hasRecentSearches) return null;

    return (
      <View style={styles.header}>
        <Text style={styles.headerText}>Recent Searches</Text>
        <TouchableOpacity onPress={handleClearHistory} style={styles.clearButton}>
          <Text style={styles.clearButtonText}>Clear</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <FadeInView style={styles.container}>
      {renderHeader()}
      <FlatList
        data={suggestions.slice(0, maxItems)}
        renderItem={renderSuggestion}
        keyExtractor={(item, index) => `${item.text}-${index}`}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </FadeInView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginTop: theme.spacing.sm,
    maxHeight: 200,
    ...theme.shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerText: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.fontWeights.medium,
  },
  clearButton: {
    padding: theme.spacing.xs,
  },
  clearButtonText: {
    ...theme.typography.styles.caption,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeights.medium,
  },
  list: {
    maxHeight: 160,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  suggestionIcon: {
    marginRight: theme.spacing.sm,
  },
  suggestionText: {
    flex: 1,
    ...theme.typography.styles.body,
    color: theme.colors.text,
  },
  removeButton: {
    padding: theme.spacing.xs,
    marginLeft: theme.spacing.sm,
  },
});

export default SearchSuggestions;
