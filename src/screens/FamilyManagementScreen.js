import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Share,
} from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import FamilyService from '../services/FamilyService';
import { theme } from '../styles/theme';

const FamilyManagementScreen = ({ navigation }) => {
  const { user, family, loadFamilyInfo } = useAuth();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitations, setInvitations] = useState([]);
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    if (user) {
      loadFamilyData();
    }
  }, [user]);

  const loadFamilyData = async () => {
    try {
      setLoading(true);
      
      // Reload family info
      await loadFamilyInfo(user.id);
      
      // Load invitations if admin
      if (family?.isAdmin) {
        const inviteResult = await FamilyService.getFamilyInvitations(family.id);
        if (inviteResult.success) {
          setInvitations(inviteResult.data);
        }
      }
    } catch (error) {
      console.error('Error loading family data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFamilyData();
    setRefreshing(false);
  };

  const handleInviteMember = async () => {
    if (!inviteEmail.trim()) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    setLoading(true);
    const result = await FamilyService.sendInvitation(
      family.id,
      user.id,
      inviteEmail.toLowerCase().trim()
    );

    if (result.success) {
      Alert.alert(
        'Invitation Sent! 🎉',
        `An invitation has been sent to ${inviteEmail}.\n\nInvitation Code: ${result.invitationCode}\n\nThey can use this code to join your family.`,
        [
          {
            text: 'Share Code',
            onPress: () => shareInvitationCode(result.invitationCode, inviteEmail),
          },
          { text: 'OK' },
        ]
      );
      setInviteEmail('');
      setShowInviteModal(false);
      loadFamilyData();
    } else {
      Alert.alert('Error', result.error || 'Failed to send invitation');
    }
    setLoading(false);
  };

  const shareInvitationCode = async (code, email) => {
    try {
      await Share.share({
        message: `You're invited to join ${family.name}! 🎉\n\nDownload the CFL Hymnal app and use this invitation code during signup or in your profile:\n\n${code}\n\nThis invitation expires in 7 days.`,
        title: `Join ${family.name} on CFL Hymnal`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleRemoveMember = (memberId, memberName) => {
    Alert.alert(
      'Remove Member',
      `Are you sure you want to remove ${memberName} from the family?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const result = await FamilyService.removeFamilyMember(
              family.id,
              memberId,
              user.id
            );
            if (result.success) {
              Alert.alert('Success', 'Member removed');
              loadFamilyData();
            } else {
              Alert.alert('Error', result.error || 'Failed to remove member');
            }
          },
        },
      ]
    );
  };

  const handleLeaveFamily = () => {
    Alert.alert(
      'Leave Family',
      'Are you sure you want to leave this family? You will lose access to shared premium features.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            const result = await FamilyService.leaveFamily(family.id, user.id);
            if (result.success) {
              Alert.alert('Left Family', 'You have left the family', [
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
              loadFamilyData();
            } else {
              Alert.alert('Error', result.error || 'Failed to leave family');
            }
          },
        },
      ]
    );
  };

  const handleCancelInvitation = (invitationId) => {
    Alert.alert(
      'Cancel Invitation',
      'Are you sure you want to cancel this invitation?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          onPress: async () => {
            const result = await FamilyService.cancelInvitation(invitationId, user.id);
            if (result.success) {
              Alert.alert('Success', 'Invitation canceled');
              loadFamilyData();
            } else {
              Alert.alert('Error', result.error || 'Failed to cancel invitation');
            }
          },
        },
      ]
    );
  };

  if (!family) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Family Plan</Text>
        </View>
        <View style={styles.emptyContainer}>
          <MaterialIcons name="people-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={styles.emptyTitle}>No Family Plan</Text>
          <Text style={styles.emptyText}>
            You're not part of a family plan yet. Create one during signup or accept an invitation.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Family Plan</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Family Info Card */}
        <View style={styles.familyCard}>
          <View style={styles.familyHeader}>
            <MaterialIcons name="people" size={32} color={theme.colors.primary} />
            <View style={styles.familyInfo}>
              <Text style={styles.familyName}>{family.name}</Text>
              <Text style={styles.familyRole}>
                {family.isAdmin ? 'Family Admin' : 'Family Member'}
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{family.memberCount}</Text>
              <Text style={styles.statLabel}>Members</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{family.availableSlots}</Text>
              <Text style={styles.statLabel}>Available Slots</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, family.subscription_status === 'active' && styles.statValueActive]}>
                {family.subscription_status === 'active' ? 'Active' : 'Free'}
              </Text>
              <Text style={styles.statLabel}>Status</Text>
            </View>
          </View>
        </View>

        {/* Members List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Family Members ({family.memberCount}/{family.max_members})</Text>
          {family.members.map((member) => (
            <View key={member.id} style={styles.memberCard}>
              <View style={styles.memberInfo}>
                <View style={styles.memberAvatar}>
                  <Text style={styles.memberAvatarText}>
                    {member.user?.first_name?.charAt(0) || '?'}
                  </Text>
                </View>
                <View style={styles.memberDetails}>
                  <Text style={styles.memberName}>
                    {member.user?.first_name} {member.user?.last_name}
                    {member.user.id === user.id && ' (You)'}
                  </Text>
                  <Text style={styles.memberEmail}>{member.user?.email}</Text>
                </View>
              </View>
              <View style={styles.memberActions}>
                {member.role === 'admin' && (
                  <View style={styles.adminBadge}>
                    <Text style={styles.adminBadgeText}>ADMIN</Text>
                  </View>
                )}
                {family.isAdmin && member.user.id !== user.id && (
                  <TouchableOpacity
                    onPress={() => handleRemoveMember(member.user.id, member.user?.first_name)}
                    style={styles.removeButton}
                  >
                    <MaterialIcons name="close" size={20} color={theme.colors.error} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>

        {/* Pending Invitations (Admin Only) */}
        {family.isAdmin && invitations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Invitations</Text>
            {invitations.filter(inv => inv.status === 'pending').map((invitation) => (
              <View key={invitation.id} style={styles.invitationCard}>
                <View style={styles.invitationInfo}>
                  <MaterialIcons name="email" size={20} color={theme.colors.textSecondary} />
                  <View style={styles.invitationDetails}>
                    <Text style={styles.invitationEmail}>{invitation.invitee_email}</Text>
                    <Text style={styles.invitationCode}>Code: {invitation.invitation_code}</Text>
                    <Text style={styles.invitationExpiry}>
                      Expires: {new Date(invitation.expires_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => handleCancelInvitation(invitation.id)}
                  style={styles.cancelButton}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Actions */}
        <View style={styles.section}>
          {family.isAdmin && family.availableSlots > 0 && (
            <TouchableOpacity style={styles.inviteButton} onPress={() => setShowInviteModal(true)}>
              <MaterialIcons name="person-add" size={24} color={theme.colors.white} />
              <Text style={styles.inviteButtonText}>Invite Family Member</Text>
            </TouchableOpacity>
          )}

          {!family.isAdmin && (
            <TouchableOpacity style={styles.leaveButton} onPress={handleLeaveFamily}>
              <MaterialIcons name="exit-to-app" size={24} color={theme.colors.error} />
              <Text style={styles.leaveButtonText}>Leave Family</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Invite Modal */}
        {showInviteModal && (
          <View style={styles.modal}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Invite Family Member</Text>
              <Text style={styles.modalDescription}>
                Enter the email address of the person you want to invite.
                They'll receive an invitation code to join your family.
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Email address"
                placeholderTextColor={theme.colors.textSecondary}
                value={inviteEmail}
                onChangeText={setInviteEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelButton}
                  onPress={() => {
                    setShowInviteModal(false);
                    setInviteEmail('');
                  }}
                >
                  <Text style={styles.modalCancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalInviteButton}
                  onPress={handleInviteMember}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.colors.white} />
                  ) : (
                    <Text style={styles.modalInviteButtonText}>Send Invitation</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: theme.spacing.xs,
    marginRight: theme.spacing.sm,
  },
  headerTitle: {
    ...theme.typography.styles.heading2,
    color: theme.colors.text,
  },
  scrollView: {
    flex: 1,
  },
  familyCard: {
    backgroundColor: theme.colors.surface,
    margin: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.md,
  },
  familyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  familyInfo: {
    marginLeft: theme.spacing.md,
    flex: 1,
  },
  familyName: {
    ...theme.typography.styles.heading2,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  familyRole: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    ...theme.typography.styles.heading2,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  statValueActive: {
    color: theme.colors.success || theme.colors.primary,
  },
  statLabel: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
  },
  statDivider: {
    width: 1,
    height: '100%',
    backgroundColor: theme.colors.border,
  },
  section: {
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    ...theme.typography.styles.subtitle,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.semibold,
    marginBottom: theme.spacing.md,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  memberAvatarText: {
    ...theme.typography.styles.subtitle,
    color: theme.colors.white,
    fontWeight: theme.typography.fontWeights.bold,
  },
  memberDetails: {
    flex: 1,
  },
  memberName: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.semibold,
    marginBottom: theme.spacing.xs,
  },
  memberEmail: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
  },
  memberActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  adminBadge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  adminBadgeText: {
    ...theme.typography.styles.caption,
    color: theme.colors.white,
    fontWeight: theme.typography.fontWeights.bold,
    fontSize: 10,
  },
  removeButton: {
    padding: theme.spacing.xs,
  },
  invitationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  invitationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  invitationDetails: {
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  invitationEmail: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  invitationCode: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  invitationExpiry: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
  },
  cancelButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  cancelButtonText: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.error,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  inviteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadows.sm,
  },
  inviteButtonText: {
    ...theme.typography.styles.button,
    color: theme.colors.white,
    marginLeft: theme.spacing.sm,
  },
  leaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  leaveButtonText: {
    ...theme.typography.styles.button,
    color: theme.colors.error,
    marginLeft: theme.spacing.sm,
  },
  modal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    ...theme.typography.styles.heading2,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  modalDescription: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },
  modalInput: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  modalCancelButton: {
    flex: 1,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  modalCancelButtonText: {
    ...theme.typography.styles.button,
    color: theme.colors.text,
  },
  modalInviteButton: {
    flex: 1,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
  },
  modalInviteButtonText: {
    ...theme.typography.styles.button,
    color: theme.colors.white,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xxl,
  },
  emptyTitle: {
    ...theme.typography.styles.heading2,
    color: theme.colors.text,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  emptyText: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default FamilyManagementScreen;

