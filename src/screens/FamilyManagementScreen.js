import React, { useState, useEffect, useCallback } from 'react';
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
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import FamilyService from '../services/FamilyService';
import { theme } from '../styles/theme';

const FamilyManagementScreen = ({ navigation }) => {
  const { user, family, loadFamilyInfo } = useAuth();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [members, setMembers] = useState([]); // FIXED: Added members state
  const [invitations, setInvitations] = useState([]);
  const [inviteeEmail, setInviteeEmail] = useState('');
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    if (user && family) {
      loadFamilyData();
    }
  }, [user, family?.id]);

  const loadFamilyData = useCallback(async () => {
    if (!family?.id) return;
    
    try {
      setLoading(true);
      
      // Load family members
      const membersResult = await FamilyService.getFamilyMembers(family.id);
      if (membersResult.success) {
        setMembers(membersResult.data || []);
      }
      
      // Load invitations if admin
      if (family.isAdmin) {
        const inviteResult = await FamilyService.getFamilyInvitations(family.id);
        if (inviteResult.success) {
          setInvitations(inviteResult.data || []);
        }
      }
    } catch (error) {
      console.error('Error loading family data:', error);
    } finally {
      setLoading(false);
    }
  }, [family?.id, family?.isAdmin]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadFamilyInfo(user.id);
    await loadFamilyData();
    setRefreshing(false);
  }, [user?.id, loadFamilyInfo, loadFamilyData]);

  const handleSendInvitation = async () => {
    if (!family?.isAdmin) {
      Alert.alert('Error', 'Only family administrators can send invitations.');
      return;
    }
    
    if (!inviteeEmail.trim()) {
      Alert.alert('Error', 'Please enter an email address.');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteeEmail)) {
      Alert.alert('Error', 'Please enter a valid email address.');
      return;
    }

    setLoading(true);
    const result = await FamilyService.sendInvitation(
      family.id,
      user.id,
      inviteeEmail.toLowerCase().trim()
    );

    if (result.success) {
      Alert.alert(
        'Invitation Sent! 🎉',
        `An invitation has been sent to ${inviteeEmail} with code: ${result.invitationCode}. You can share this code directly.`,
        [
          { text: 'Share Code', onPress: () => handleShareCode(result.invitationCode) },
          { text: 'OK' }
        ]
      );
      setInviteeEmail('');
      loadFamilyData();
    } else {
      Alert.alert('Error', result.error || 'Failed to send invitation.');
    }
    setLoading(false);
  };

  const handleShareCode = async (code) => {
    try {
      await Share.share({
        message: `You're invited to join my family on CFL Hymnal! Use code: ${code} to join. Download the app here: [App Store/Play Store Link]`,
        url: `cflhymnal://invite/${code}`
      });
    } catch (error) {
      console.error('Error sharing invitation code:', error);
      Alert.alert('Error', 'Failed to share invitation code.');
    }
  };

  const handleJoinFamily = async () => {
    if (!joinCode.trim()) {
      Alert.alert('Error', 'Please enter an invitation code.');
      return;
    }

    if (!FamilyService.validateInvitationCode(joinCode)) {
      Alert.alert('Invalid Code', 'The invitation code format is incorrect. It should be CFL-XXXXXX.');
      return;
    }

    setLoading(true);
    const result = await FamilyService.acceptInvitationByCode(
      joinCode.toUpperCase().trim(),
      user.id,
      user.email
    );

    if (result.success) {
      Alert.alert(
        'Success! 🎉',
        'You have successfully joined the family plan!\n\nYou now have premium access to all features.',
        [{ text: 'OK', onPress: async () => {
          setJoinCode('');
          await loadFamilyInfo(user.id);
          loadFamilyData();
        }}]
      );
    } else {
      // Handle subscription conflict
      if (result.code === 'ACTIVE_INDIVIDUAL_SUBSCRIPTION') {
        Alert.alert(
          '⚠️ Active Subscription Detected',
          result.message || 'You have an active individual subscription. Please cancel it first in Google Play Store before joining a family plan.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open Play Store', 
              onPress: () => {
                // Open Google Play Store subscription page
                const playStoreUrl = 'https://play.google.com/store/account/subscriptions';
                Linking.openURL(playStoreUrl).catch(err => {
                  console.error('Failed to open Play Store:', err);
                  Alert.alert('Error', 'Could not open Play Store. Please manage your subscriptions manually.');
                });
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to join family.');
      }
    }
    setLoading(false);
  };

  const handleRemoveMember = async (memberId, memberName) => {
    Alert.alert(
      'Remove Member',
      `Are you sure you want to remove ${memberName} from your family?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            const result = await FamilyService.removeMember(family.id, memberId);
            if (result.success) {
              Alert.alert('Success', `${memberName} has been removed.`);
              loadFamilyData();
            } else {
              Alert.alert('Error', result.error || 'Failed to remove member.');
            }
            setLoading(false);
          },
        },
      ]
    );
  };

  const handleLeaveFamily = async () => {
    Alert.alert(
      'Leave Family',
      'Are you sure you want to leave this family? You will lose shared premium access.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            const result = await FamilyService.leaveFamily(family.id, user.id);
            if (result.success) {
              Alert.alert('Success', 'You have left the family.');
              navigation.goBack();
              await loadFamilyInfo(user.id);
            } else {
              Alert.alert('Error', result.error || 'Failed to leave family.');
            }
            setLoading(false);
          },
        },
      ]
    );
  };

  if (loading && !family) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading family data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Family Plan</Text>
          <View style={{ width: 24 }} />
        </View>

        {family ? (
          <>
            {/* Family Overview Card */}
            <View style={styles.card}>
              <MaterialIcons name="people" size={40} color={theme.colors.primary} style={styles.cardIcon} />
              <Text style={styles.cardTitle}>{family.name}</Text>
              <Text style={styles.cardSubtitle}>
                {family.isAdmin ? 'Family Administrator' : 'Family Member'}
              </Text>
              <View style={styles.memberCountContainer}>
                <Text style={styles.memberCountText}>
                  {members.length}/{family.max_members} Members
                </Text>
              </View>
              {family.isAdmin && (
                <Text style={styles.adminNote}>
                  You can invite {family.max_members - members.length} more members.
                </Text>
              )}
            </View>

            {/* Invite Members Section (Admin Only) */}
            {family.isAdmin && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Invite Members</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    placeholder="Invitee Email"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={inviteeEmail}
                    onChangeText={setInviteeEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    style={[
                      styles.inviteButton,
                      (loading || members.length >= family.max_members) && styles.buttonDisabled
                    ]}
                    onPress={handleSendInvitation}
                    disabled={loading || members.length >= family.max_members}
                  >
                    {loading ? (
                      <ActivityIndicator color={theme.colors.white} />
                    ) : (
                      <Text style={styles.inviteButtonText}>Send Invite</Text>
                    )}
                  </TouchableOpacity>
                </View>
                {members.length >= family.max_members && (
                  <Text style={styles.limitReachedText}>Family member limit reached.</Text>
                )}
              </View>
            )}

            {/* Current Members */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Current Members</Text>
              {members.length === 0 ? (
                <Text style={styles.emptyText}>No members yet. Invite someone!</Text>
              ) : (
                members.map((member) => (
                  <View key={member.id} style={styles.memberItem}>
                    <MaterialIcons name="person" size={20} color={theme.colors.text} />
                    <View style={styles.memberInfo}>
                      <Text style={styles.memberName}>
                        {member.first_name} {member.last_name} {member.id === user.id ? '(You)' : ''}
                      </Text>
                      <Text style={styles.memberEmail}>{member.email}</Text>
                    </View>
                    {family.isAdmin && member.id !== user.id && (
                      <TouchableOpacity
                        onPress={() => handleRemoveMember(member.id, member.first_name)}
                        style={styles.removeButton}
                      >
                        <MaterialIcons name="close" size={20} color={theme.colors.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}
            </View>

            {/* Pending Invitations (Admin Only) */}
            {family.isAdmin && invitations.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Pending Invitations</Text>
                {invitations.map((invite) => (
                  <View key={invite.id} style={styles.memberItem}>
                    <MaterialIcons name="mail" size={20} color={theme.colors.textSecondary} />
                    <View style={styles.memberInfo}>
                      <Text style={styles.memberName}>{invite.invitee_email}</Text>
                      <Text style={styles.memberEmail}>
                        Code: {invite.invitation_code} • Expires: {new Date(invite.expires_at).toLocaleDateString()}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleShareCode(invite.invitation_code)}
                      style={styles.shareButton}
                    >
                      <MaterialIcons name="share" size={20} color={theme.colors.primary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Leave Family Button (Members Only) */}
            {!family.isAdmin && (
              <TouchableOpacity style={styles.leaveFamilyButton} onPress={handleLeaveFamily}>
                <MaterialIcons name="exit-to-app" size={24} color={theme.colors.white} />
                <Text style={styles.leaveFamilyButtonText}>Leave Family</Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          // User is logged in but not in a family
          <View style={styles.noFamilyContainer}>
            <MaterialIcons name="family-restroom" size={80} color={theme.colors.textSecondary} />
            <Text style={styles.noFamilyTitle}>Not part of a Family Plan</Text>
            <Text style={styles.noFamilySubtitle}>
              Join an existing family using an invitation code.
            </Text>

            {/* Join Family Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Join a Family</Text>
              <Text style={styles.sectionDescription}>
                Enter the invitation code you received (format: CFL-XXXXXX)
              </Text>
              <View style={styles.joinCodeContainer}>
                <TextInput
                  style={styles.joinCodeInput}
                  placeholder="CFL-XXXXXX"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={joinCode}
                  onChangeText={setJoinCode}
                  autoCapitalize="characters"
                  maxLength={10}
                  textAlign="center"
                />
              </View>
              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.joinButtonFull, loading && styles.buttonDisabled]}
                  onPress={handleJoinFamily}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.colors.white} />
                  ) : (
                    <Text style={styles.joinButtonText}>Join Family</Text>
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
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: theme.colors.textSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  card: {
    backgroundColor: theme.colors.surface,
    margin: 20,
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  cardIcon: {
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 5,
  },
  cardSubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginBottom: 10,
  },
  memberCountContainer: {
    backgroundColor: theme.colors.primaryLight || '#E3F2FD',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginBottom: 10,
  },
  memberCountText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  adminNote: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 5,
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 10,
  },
  sectionDescription: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: 15,
    lineHeight: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.colors.text,
    marginRight: 10,
  },
  joinCodeContainer: {
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderRadius: 12,
    borderStyle: 'dashed',
    padding: 5,
    marginBottom: 20,
  },
  joinCodeInput: {
    backgroundColor: 'transparent',
    paddingVertical: 18,
    paddingHorizontal: 20,
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    letterSpacing: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  inviteButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inviteButtonText: {
    color: theme.colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  joinButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginTop: 0,
  },
  joinButtonFull: {
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 50,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  joinButtonText: {
    color: theme.colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  limitReachedText: {
    color: theme.colors.error,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  memberInfo: {
    flex: 1,
    marginLeft: 10,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.text,
  },
  memberEmail: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  removeButton: {
    padding: 5,
  },
  shareButton: {
    padding: 5,
    marginLeft: 10,
  },
  leaveFamilyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.error,
    margin: 20,
    padding: 15,
    borderRadius: 10,
  },
  leaveFamilyButtonText: {
    color: theme.colors.white,
    fontWeight: 'bold',
    fontSize: 18,
    marginLeft: 10,
  },
  noFamilyContainer: {
    alignItems: 'center',
    padding: 20,
  },
  noFamilyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  noFamilySubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 30,
  },
  emptyText: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default FamilyManagementScreen;
