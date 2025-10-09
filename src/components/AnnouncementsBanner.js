import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';
import AnnouncementsService from '../services/AnnouncementsService';

const AnnouncementsBanner = ({ onAnnouncementPress }) => {
  const [announcements, setAnnouncements] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const loadAnnouncements = async () => {
    try {
      setIsLoading(true);
      const unreadAnnouncements = await AnnouncementsService.loadAnnouncements();
      setAnnouncements(unreadAnnouncements);
    } catch (error) {
      console.error('❌ Error loading announcements:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnnouncementPress = (announcement) => {
    setSelectedAnnouncement(announcement);
    setShowModal(true);
    
    // Mark as read
    AnnouncementsService.markAsRead(announcement.id);
    
    // Update local state
    setAnnouncements(prev => 
      prev.filter(a => a.id !== announcement.id)
    );
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedAnnouncement(null);
  };

  const handleActionPress = () => {
    if (selectedAnnouncement?.action_url) {
      // Handle action URL (could be a hymn ID, external link, etc.)
      if (onAnnouncementPress) {
        onAnnouncementPress(selectedAnnouncement);
      }
      handleCloseModal();
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#FF4444';
      case 'medium': return '#FF9800';
      case 'low': return '#4CAF50';
      default: return theme.colors.primary;
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'check-circle';
      default: return 'campaign';
    }
  };

  if (isLoading || announcements.length === 0) {
    return null;
  }

  return (
    <>
      {/* Banner */}
      <View style={styles.bannerContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.bannerScroll}
        >
          {announcements.map((announcement) => (
            <TouchableOpacity
              key={announcement.id}
              style={[
                styles.banner,
                { borderLeftColor: getPriorityColor(announcement.priority) }
              ]}
              onPress={() => handleAnnouncementPress(announcement)}
              activeOpacity={0.8}
            >
              <View style={styles.bannerContent}>
                <MaterialIcons 
                  name={getPriorityIcon(announcement.priority)} 
                  size={20} 
                  color={getPriorityColor(announcement.priority)} 
                />
                <Text style={styles.bannerTitle} numberOfLines={1}>
                  {announcement.title}
                </Text>
                <MaterialIcons name="arrow-forward-ios" size={16} color={theme.colors.textSecondary} />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedAnnouncement?.title}
            </Text>
            <TouchableOpacity onPress={handleCloseModal} style={styles.closeButton}>
              <MaterialIcons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.modalMessage}>
              {selectedAnnouncement?.message}
            </Text>

            {selectedAnnouncement?.action_text && (
              <View style={styles.actionContainer}>
                <Text style={styles.actionLabel}>Action:</Text>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={handleActionPress}
                >
                  <Text style={styles.actionButtonText}>
                    {selectedAnnouncement.action_text}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.lightGray,
  },
  bannerScroll: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  banner: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginRight: theme.spacing.sm,
    borderLeftWidth: 4,
    ...theme.shadows.sm,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 200,
  },
  bannerTitle: {
    ...theme.typography.styles.body,
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
    marginRight: theme.spacing.sm,
    flex: 1,
    fontWeight: theme.typography.fontWeights.medium,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.lightGray,
  },
  modalTitle: {
    ...theme.typography.styles.heading3,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.bold,
    flex: 1,
  },
  closeButton: {
    padding: theme.spacing.sm,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  modalMessage: {
    ...theme.typography.styles.body,
    color: theme.colors.text,
    lineHeight: 24,
    marginBottom: theme.spacing.lg,
  },
  actionContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    ...theme.shadows.sm,
  },
  actionLabel: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  actionButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
  },
  actionButtonText: {
    ...theme.typography.styles.body,
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeights.bold,
  },
});

export default AnnouncementsBanner;

