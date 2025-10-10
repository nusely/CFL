/**
 * EmailService - Sends emails via backend API
 * 
 * Emails sent:
 * - Family invitations
 * - Email verification
 * - Password reset
 * 
 * Note: Actual email sending happens on the backend (Supabase Edge Function or Vercel API route)
 * This service just calls the backend endpoint
 */

class EmailService {
  // Backend API URLs (configure this for your environment)
  static API_URL = 'https://admin.cflhymnal.com/api';

  /**
   * Send family invitation email
   * 
   * @param {string} inviteeEmail - Email address of person being invited
   * @param {string} inviterName - Name of person sending invitation
   * @param {string} familyName - Name of the family
   * @param {string} invitationCode - Invitation code (CFL-XXXXXX)
   * @param {boolean} userExists - Whether invitee already has an account
   */
  static async sendFamilyInvitation(inviteeEmail, inviterName, familyName, invitationCode, userExists = false) {
    try {
      console.log('📧 Sending family invitation email to:', inviteeEmail);

      const response = await fetch(`${this.API_URL}/send-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'family_invitation',
          to: inviteeEmail,
          data: {
            inviterName,
            familyName,
            invitationCode,
            userExists,
            deepLink: `cflhymnal://invite/${invitationCode}`,
          },
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send invitation email');
      }

      console.log('✅ Family invitation email sent successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error sending family invitation email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send email verification link
   * 
   * @param {string} email - User's email address
   * @param {string} verificationToken - Verification token
   */
  static async sendEmailVerification(email, verificationToken) {
    try {
      console.log('📧 Sending email verification to:', email);

      const response = await fetch(`${this.API_URL}/send-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'email_verification',
          to: email,
          data: {
            verificationToken,
            deepLink: `cflhymnal://verify/${verificationToken}`,
          },
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send verification email');
      }

      console.log('✅ Email verification sent successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error sending email verification:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send password reset email
   * 
   * @param {string} email - User's email address
   * @param {string} resetToken - Password reset token
   */
  static async sendPasswordReset(email, resetToken) {
    try {
      console.log('📧 Sending password reset email to:', email);

      const response = await fetch(`${this.API_URL}/send-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'password_reset',
          to: email,
          data: {
            resetToken,
            deepLink: `cflhymnal://reset/${resetToken}`,
          },
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send password reset email');
      }

      console.log('✅ Password reset email sent successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error sending password reset email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Fallback: Send invitation via SMS (if email fails)
   * 
   * @param {string} phoneNumber - Phone number with country code
   * @param {string} invitationCode - Invitation code
   */
  static async sendInvitationSMS(phoneNumber, invitationCode) {
    try {
      console.log('📱 Sending invitation SMS to:', phoneNumber);

      const message = `You're invited to join CFL Hymnal! Use code: ${invitationCode}. Download the app and enter this code to join the family plan.`;

      const response = await fetch(`${this.API_URL}/send-sms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: phoneNumber,
          message,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send SMS');
      }

      console.log('✅ SMS sent successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error sending SMS:', error);
      return { success: false, error: error.message };
    }
  }
}

export default EmailService;

