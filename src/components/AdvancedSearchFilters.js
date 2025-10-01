import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Switch,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';

const AdvancedSearchFilters = ({ 
  visible, 
  onClose, 
  filters, 
  onFiltersChange,
  availableThemes,
  availableCollections 
}) => {
  const [localFilters, setLocalFilters] = useState(filters);

  const handleFilterChange = (key, value) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
  };

  const handleApplyFilters = () => {
    onFiltersChange(localFilters);
    onClose();
  };

  const handleResetFilters = () => {
    const resetFilters = {
      collections: [],
      themes: [],
      hasAudio: null,
      sortBy: 'title',
      sortOrder: 'asc',
    };
    setLocalFilters(resetFilters);
    onFiltersChange(resetFilters);
  };

  const renderCollectionFilter = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterTitle}>Collections</Text>
      <View style={styles.filterOptions}>
        {availableCollections.map((collection) => (
          <TouchableOpacity
            key={collection}
            style={[
              styles.filterOption,
              localFilters.collections.includes(collection) && styles.filterOptionSelected,
            ]}
            onPress={() => {
              const newCollections = localFilters.collections.includes(collection)
                ? localFilters.collections.filter(c => c !== collection)
                : [...localFilters.collections, collection];
              handleFilterChange('collections', newCollections);
            }}
          >
            <Text
              style={[
                styles.filterOptionText,
                localFilters.collections.includes(collection) && styles.filterOptionTextSelected,
              ]}
            >
              {collection}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderThemeFilter = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterTitle}>Themes</Text>
      <View style={styles.filterOptions}>
        {availableThemes.map((themeName) => (
          <TouchableOpacity
            key={themeName}
            style={[
              styles.filterOption,
              localFilters.themes.includes(themeName) && styles.filterOptionSelected,
            ]}
            onPress={() => {
              const newThemes = localFilters.themes.includes(themeName)
                ? localFilters.themes.filter(t => t !== themeName)
                : [...localFilters.themes, themeName];
              handleFilterChange('themes', newThemes);
            }}
          >
            <Text
              style={[
                styles.filterOptionText,
                localFilters.themes.includes(themeName) && styles.filterOptionTextSelected,
              ]}
            >
              {themeName}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderAudioFilter = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterTitle}>Audio Available</Text>
      <View style={styles.switchContainer}>
        <Text style={styles.switchLabel}>Only hymns with audio</Text>
        <Switch
          value={localFilters.hasAudio === true}
          onValueChange={(value) => handleFilterChange('hasAudio', value ? true : null)}
          trackColor={{ false: theme.colors.gray, true: theme.colors.primary }}
          thumbColor={localFilters.hasAudio === true ? theme.colors.white : theme.colors.lightGray}
        />
      </View>
    </View>
  );

  const renderSortOptions = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterTitle}>Sort By</Text>
      <View style={styles.sortContainer}>
        <View style={styles.sortRow}>
          <Text style={styles.sortLabel}>Sort by:</Text>
          <View style={styles.sortButtons}>
            {['title', 'number', 'author', 'collection'].map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.sortButton,
                  localFilters.sortBy === option && styles.sortButtonSelected,
                ]}
                onPress={() => handleFilterChange('sortBy', option)}
              >
                <Text
                  style={[
                    styles.sortButtonText,
                    localFilters.sortBy === option && styles.sortButtonTextSelected,
                  ]}
                >
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={styles.sortRow}>
          <Text style={styles.sortLabel}>Order:</Text>
          <View style={styles.sortButtons}>
            {['asc', 'desc'].map((order) => (
              <TouchableOpacity
                key={order}
                style={[
                  styles.sortButton,
                  localFilters.sortOrder === order && styles.sortButtonSelected,
                ]}
                onPress={() => handleFilterChange('sortOrder', order)}
              >
                <MaterialIcons
                  name={order === 'asc' ? 'arrow-upward' : 'arrow-downward'}
                  size={16}
                  color={localFilters.sortOrder === order ? theme.colors.white : theme.colors.text}
                />
                <Text
                  style={[
                    styles.sortButtonText,
                    localFilters.sortOrder === order && styles.sortButtonTextSelected,
                  ]}
                >
                  {order === 'asc' ? 'A-Z' : 'Z-A'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Advanced Filters</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialIcons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {renderCollectionFilter()}
          {renderThemeFilter()}
          {renderAudioFilter()}
          {renderSortOptions()}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleResetFilters}
          >
            <Text style={styles.resetButtonText}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.applyButton}
            onPress={handleApplyFilters}
          >
            <Text style={styles.applyButtonText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 12,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cardBackground,
  },
  filterOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterOptionText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  filterOptionTextSelected: {
    color: theme.colors.white,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchLabel: {
    fontSize: 16,
    color: theme.colors.text,
  },
  sortContainer: {
    gap: 16,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sortLabel: {
    fontSize: 16,
    color: theme.colors.text,
    minWidth: 80,
  },
  sortButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cardBackground,
    gap: 4,
  },
  sortButtonSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  sortButtonText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  sortButtonTextSelected: {
    color: theme.colors.white,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 16,
    color: theme.colors.text,
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    color: theme.colors.white,
    fontWeight: '600',
  },
});

export default AdvancedSearchFilters;
