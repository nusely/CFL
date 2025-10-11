/**
 * API Route: Auto-confirm Email for Invitation Signups
 * 
 * When a user signs up with a valid invitation code, we can auto-confirm their email
 * since the invitation itself validates the email ownership.
 * 
 * Uses SERVICE_ROLE_KEY to bypass email confirmation requirement.
 */

import { createClient } from '@supabase/supabase-js';

// Create admin client with service role (bypasses RLS and can confirm emails)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { userId, email, invitationCode } = req.body;

    if (!userId || !email || !invitationCode) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    console.log(`🔐 Auto-confirming email for invitation signup: ${email}`);

    // 1. Verify the invitation code is valid for this email
    const { data: invitation, error: inviteError } = await supabaseAdmin
      .from('family_invitations')
      .select('*')
      .eq('invitation_code', invitationCode.toUpperCase())
      .eq('invitee_email', email)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .single();

    if (inviteError || !invitation) {
      console.error('❌ Invalid invitation:', inviteError);
      return res.status(400).json({ 
        error: 'Invalid or expired invitation code',
        details: 'The invitation code does not match this email or has expired.'
      });
    }

    console.log('✅ Invitation code verified for:', email);

    // 2. Auto-confirm the user's email using admin API
    const { data: updateData, error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      userId,
      { 
        email_confirm: true,
        user_metadata: {
          email_confirmed_via: 'invitation_code',
          invitation_code: invitationCode,
          confirmed_at: new Date().toISOString()
        }
      }
    );

    if (updateError) {
      console.error('❌ Error confirming email:', updateError);
      return res.status(500).json({ 
        error: 'Failed to confirm email',
        details: updateError.message 
      });
    }

    console.log('✅ Email auto-confirmed for invitation signup:', email);

    return res.status(200).json({ 
      success: true,
      message: 'Email confirmed successfully',
      userId: userId,
      emailConfirmed: true
    });

  } catch (error) {
    console.error('❌ Error in confirm-email-with-invitation:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: error.message 
    });
  }
}

