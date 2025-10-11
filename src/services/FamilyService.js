import { supabase } from '../config/supabase';
import EmailService from './EmailService';

/**
 * FamilyService - Manages family subscriptions
 * 
 * Features:
 * - Create family groups
 * - Invite family members
 * - Accept/decline invitations
 * - Manage family membership
 * - Check family subscription status
 */

class FamilyService {
  /**
   * Create a new family group
   */
  static async createFamily(userId, familyName) {
    try {
      console.log('📝 Creating family:', familyName);

      // Create family
      const { data: family, error: familyError } = await supabase
        .from('families')
        .insert({
          admin_user_id: userId,
          name: familyName,
          plan_type: 'family',
          subscription_status: 'family', // Family subscription $9.99/month
        })
        .select()
        .single();

      if (familyError) {
        console.error('❌ Error creating family:', familyError);
        return { success: false, error: familyError.message };
      }

      // Add creator as first member (admin role)
      const { error: memberError } = await supabase
        .from('family_members')
        .insert({
          family_id: family.id,
          user_id: userId,
          role: 'admin',
        });

      if (memberError) {
        console.error('❌ Error adding family admin:', memberError);
        // Rollback: Delete the family
        await supabase.from('families').delete().eq('id', family.id);
        return { success: false, error: memberError.message };
      }

      console.log('✅ Family created successfully:', family.name);
      return { success: true, data: family };
    } catch (error) {
      console.error('❌ Error in createFamily:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get user's family information
   */
  static async getUserFamily(userId) {
    try {
      // Check if user is a family member
      const { data: membership, error: memberError } = await supabase
        .from('family_members')
        .select(`
          *,
          family:families (
            *,
            admin:users!families_admin_user_id_fkey (
              id,
              email,
              first_name,
              last_name
            )
          )
        `)
        .eq('user_id', userId)
        .single();

      if (memberError) {
        if (memberError.code === 'PGRST116') {
          // No family found
          return { success: true, data: null };
        }
        console.error('❌ Error fetching family:', memberError);
        return { success: false, error: memberError.message };
      }

      // Get all family members
      const { data: members, error: membersError } = await supabase
        .from('family_members')
        .select(`
          *,
          user:users (
            id,
            email,
            first_name,
            last_name
          )
        `)
        .eq('family_id', membership.family.id);

      if (membersError) {
        console.error('❌ Error fetching family members:', membersError);
      }

      const familyData = {
        ...membership.family,
        userRole: membership.role,
        isAdmin: membership.role === 'admin',
        members: members || [],
        memberCount: members?.length || 0,
        availableSlots: (membership.family.max_members || 6) - (members?.length || 0),
      };

      console.log('✅ Family data loaded:', familyData.name);
      return { success: true, data: familyData };
    } catch (error) {
      console.error('❌ Error in getUserFamily:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send family invitation
   */
  static async sendInvitation(familyId, inviterUserId, inviteeEmail) {
    try {
      console.log('📧 Sending invitation to:', inviteeEmail);

      // Check if family has available slots
      const { data: family, error: familyError } = await supabase
        .from('families')
        .select('*, members:family_members(count)')
        .eq('id', familyId)
        .single();

      if (familyError) {
        return { success: false, error: familyError.message };
      }

      const memberCount = family.members[0]?.count || 0;
      if (memberCount >= family.max_members) {
        return { success: false, error: 'Family has reached maximum member limit' };
      }

      // Check if invitation already exists
      const { data: existing } = await supabase
        .from('family_invitations')
        .select('*')
        .eq('family_id', familyId)
        .eq('invitee_email', inviteeEmail)
        .in('status', ['pending', 'accepted'])
        .single();

      if (existing) {
        if (existing.status === 'accepted') {
          return { success: false, error: 'User is already a family member' };
        }
        
        // If invitation is pending, delete it and allow a new one to be sent
        // This enables "resend invitation" functionality
        console.log('⚠️ Pending invitation exists. Canceling old invitation to resend...');
        await supabase
          .from('family_invitations')
          .delete()
          .eq('id', existing.id);
        console.log('✅ Old invitation canceled. Creating new one...');
      }

      // Generate invitation code
      const invitationCode = this.generateInvitationCode();
      
      // Set expiration (7 days from now)
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      // Check if user exists
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('email', inviteeEmail)
        .single();

      // Create invitation
      const { data: invitation, error: inviteError } = await supabase
        .from('family_invitations')
        .insert({
          family_id: familyId,
          inviter_user_id: inviterUserId,
          invitee_email: inviteeEmail,
          invitee_user_id: existingUser?.id || null,
          invitation_code: invitationCode,
          status: 'pending',
          expires_at: expiresAt.toISOString(),
        })
        .select()
        .single();

      if (inviteError) {
        console.error('❌ Error creating invitation:', inviteError);
        return { success: false, error: inviteError.message };
      }

      // Get inviter's name for the email
      const { data: inviterProfile } = await supabase
        .from('users')
        .select('first_name, last_name')
        .eq('id', inviterUserId)
        .single();

      const inviterName = inviterProfile 
        ? `${inviterProfile.first_name} ${inviterProfile.last_name}`
        : 'A family member';

      // Send invitation email
      const emailResult = await EmailService.sendFamilyInvitation(
        inviteeEmail,
        inviterName,
        family.name,
        invitationCode,
        !!existingUser // userExists flag
      );

      if (!emailResult.success) {
        console.warn('⚠️ Failed to send invitation email:', emailResult.error);
        // Don't fail the invitation if email fails
      }

      console.log('✅ Invitation sent successfully. Code:', invitationCode);
      return {
        success: true,
        data: invitation,
        invitationCode,
        emailSent: emailResult.success,
      };
    } catch (error) {
      console.error('❌ Error in sendInvitation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get pending invitations for a user
   */
  static async getUserInvitations(userEmail) {
    try {
      const { data, error } = await supabase
        .from('family_invitations')
        .select(`
          *,
          family:families (
            *,
            admin:users!families_admin_user_id_fkey (
              id,
              email,
              first_name,
              last_name
            )
          ),
          inviter:users!family_invitations_inviter_user_id_fkey (
            id,
            email,
            first_name,
            last_name
          )
        `)
        .eq('invitee_email', userEmail)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString());

      if (error) {
        console.error('❌ Error fetching invitations:', error);
        return { success: false, error: error.message };
      }

      console.log(`✅ Found ${data.length} pending invitation(s)`);
      return { success: true, data: data || [] };
    } catch (error) {
      console.error('❌ Error in getUserInvitations:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Accept family invitation
   */
  static async acceptInvitation(invitationId, userId) {
    try {
      console.log('✅ Accepting invitation:', invitationId);

      // Get invitation details
      const { data: invitation, error: inviteError } = await supabase
        .from('family_invitations')
        .select('*')
        .eq('id', invitationId)
        .eq('status', 'pending')
        .single();

      if (inviteError) {
        return { success: false, error: 'Invitation not found or already processed' };
      }

      // Check if invitation is expired
      if (new Date(invitation.expires_at) < new Date()) {
        await supabase
          .from('family_invitations')
          .update({ status: 'expired' })
          .eq('id', invitationId);
        return { success: false, error: 'Invitation has expired' };
      }

      // NEW: Check if user has active individual subscription
      const { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('subscription_status, subscription_end_date')
        .eq('id', userId)
        .single();

      if (profileError) {
        console.error('❌ Error fetching user profile:', profileError);
        return { success: false, error: 'Unable to verify your subscription status. Please try again.' };
      }

      if (userProfile?.subscription_status === 'individual') {
        console.log('⚠️ User has active individual subscription - blocking family join');
        const endDate = userProfile.subscription_end_date 
          ? new Date(userProfile.subscription_end_date).toLocaleDateString()
          : 'unknown';
        
        return {
          success: false,
          error: 'ACTIVE_INDIVIDUAL_SUBSCRIPTION',
          code: 'ACTIVE_INDIVIDUAL_SUBSCRIPTION',
          subscriptionEndDate: userProfile.subscription_end_date,
          message: `You have an active individual subscription (renews: ${endDate}).\n\nTo join a family plan:\n1. Cancel your individual subscription in Google Play Store\n2. Wait for it to expire\n3. Return here and use your invitation code to join\n\nYou'll keep premium access through the family plan!`
        };
      }

      // Check if user is already in a family
      const { data: existingMembership } = await supabase
        .from('family_members')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (existingMembership) {
        return { success: false, error: 'You are already a member of another family' };
      }

      // Add user to family
      const { error: memberError } = await supabase
        .from('family_members')
        .insert({
          family_id: invitation.family_id,
          user_id: userId,
          role: 'member',
        });

      if (memberError) {
        console.error('❌ Error adding family member:', memberError);
        return { success: false, error: memberError.message };
      }

      // Update user's subscription status to 'family'
      const { error: updateUserError } = await supabase
        .from('users')
        .update({
          subscription_status: 'family',
          previous_subscription_status: userProfile?.subscription_status || null,
          subscription_migrated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      if (updateUserError) {
        console.warn('⚠️ Failed to update user subscription status:', updateUserError);
        // Don't fail the invitation - they're already added to family
      }

      // Update invitation status
      const { error: updateError } = await supabase
        .from('family_invitations')
        .update({
          status: 'accepted',
          accepted_at: new Date().toISOString(),
          invitee_user_id: userId,
        })
        .eq('id', invitationId);

      if (updateError) {
        console.error('❌ Error updating invitation:', updateError);
      }

      console.log('✅ Invitation accepted successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error in acceptInvitation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Decline family invitation
   */
  static async declineInvitation(invitationId) {
    try {
      const { error } = await supabase
        .from('family_invitations')
        .update({ status: 'declined' })
        .eq('id', invitationId);

      if (error) {
        console.error('❌ Error declining invitation:', error);
        return { success: false, error: error.message };
      }

      console.log('✅ Invitation declined');
      return { success: true };
    } catch (error) {
      console.error('❌ Error in declineInvitation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Accept invitation using invitation code
   */
  static async acceptInvitationByCode(invitationCode, userId, userEmail) {
    try {
      console.log('🔐 Accepting invitation with code:', invitationCode);

      // Find invitation by code
      const { data: invitation, error: inviteError } = await supabase
        .from('family_invitations')
        .select('*')
        .eq('invitation_code', invitationCode.toUpperCase())
        .eq('invitee_email', userEmail)
        .eq('status', 'pending')
        .single();

      if (inviteError) {
        return { success: false, error: 'Invalid or expired invitation code' };
      }

      // Use the acceptInvitation method
      return await this.acceptInvitation(invitation.id, userId);
    } catch (error) {
      console.error('❌ Error in acceptInvitationByCode:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Remove family member (admin only)
   */
  static async removeFamilyMember(familyId, memberId, adminUserId) {
    try {
      // Verify admin status
      const { data: family, error: familyError } = await supabase
        .from('families')
        .select('admin_user_id')
        .eq('id', familyId)
        .single();

      if (familyError || family.admin_user_id !== adminUserId) {
        return { success: false, error: 'Only family admin can remove members' };
      }

      // Don't allow removing the admin
      if (memberId === adminUserId) {
        return { success: false, error: 'Cannot remove family admin' };
      }

      const { error } = await supabase
        .from('family_members')
        .delete()
        .eq('family_id', familyId)
        .eq('user_id', memberId);

      if (error) {
        console.error('❌ Error removing member:', error);
        return { success: false, error: error.message };
      }

      console.log('✅ Member removed successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error in removeFamilyMember:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Leave family (member voluntarily leaves)
   */
  static async leaveFamily(familyId, userId) {
    try {
      // Check if user is admin
      const { data: family } = await supabase
        .from('families')
        .select('admin_user_id')
        .eq('id', familyId)
        .single();

      if (family && family.admin_user_id === userId) {
        return { success: false, error: 'Family admin cannot leave. Transfer admin role or delete family instead.' };
      }

      const { error } = await supabase
        .from('family_members')
        .delete()
        .eq('family_id', familyId)
        .eq('user_id', userId);

      if (error) {
        console.error('❌ Error leaving family:', error);
        return { success: false, error: error.message };
      }

      console.log('✅ Left family successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error in leaveFamily:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete family (admin only)
   */
  static async deleteFamily(familyId, adminUserId) {
    try {
      // Verify admin status
      const { data: family, error: familyError } = await supabase
        .from('families')
        .select('admin_user_id')
        .eq('id', familyId)
        .single();

      if (familyError || family.admin_user_id !== adminUserId) {
        return { success: false, error: 'Only family admin can delete the family' };
      }

      // Delete family (cascade will remove members and invitations)
      const { error } = await supabase
        .from('families')
        .delete()
        .eq('id', familyId);

      if (error) {
        console.error('❌ Error deleting family:', error);
        return { success: false, error: error.message };
      }

      console.log('✅ Family deleted successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error in deleteFamily:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if user has premium access (individual or family)
   */
  static async checkPremiumAccess(userId) {
    try {
      // Check individual subscription
      const { data: user } = await supabase
        .from('users')
        .select('subscription_status')
        .eq('id', userId)
        .single();

      if (user && user.subscription_status === 'active') {
        return { success: true, hasPremium: true, source: 'individual' };
      }

      // Check family subscription
      const { data: membership } = await supabase
        .from('family_members')
        .select(`
          family:families (
            subscription_status
          )
        `)
        .eq('user_id', userId)
        .single();

      if (membership && membership.family?.subscription_status === 'active') {
        return { success: true, hasPremium: true, source: 'family' };
      }

      return { success: true, hasPremium: false, source: null };
    } catch (error) {
      console.error('❌ Error in checkPremiumAccess:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get family invitations sent by admin
   */
  static async getFamilyInvitations(familyId) {
    try {
      const { data, error } = await supabase
        .from('family_invitations')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching family invitations:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (error) {
      console.error('❌ Error in getFamilyInvitations:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Cancel/revoke invitation (admin only)
   */
  static async cancelInvitation(invitationId, adminUserId) {
    try {
      // Verify the invitation belongs to admin's family
      const { data: invitation, error: inviteError } = await supabase
        .from('family_invitations')
        .select(`
          *,
          family:families (
            admin_user_id
          )
        `)
        .eq('id', invitationId)
        .single();

      if (inviteError || invitation.family.admin_user_id !== adminUserId) {
        return { success: false, error: 'Only family admin can cancel invitations' };
      }

      const { error } = await supabase
        .from('family_invitations')
        .delete()
        .eq('id', invitationId);

      if (error) {
        console.error('❌ Error canceling invitation:', error);
        return { success: false, error: error.message };
      }

      console.log('✅ Invitation canceled');
      return { success: true };
    } catch (error) {
      console.error('❌ Error in cancelInvitation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Generate random invitation code in format CFL-XXXXXX
   */
  static generateInvitationCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `CFL-${code}`;
  }

  /**
   * Validate invitation code format (CFL-XXXXXX)
   */
  static validateInvitationCode(code) {
    return /^CFL-[A-Z0-9]{6}$/.test(code);
  }
}

export default FamilyService;

