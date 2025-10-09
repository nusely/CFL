import { supabase } from '../config/supabase';

class EmailVerificationService {
  // Send verification email
  async sendVerificationEmail(email) {
    try {
      const { data, error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
      });

      if (error) throw error;
      return { success: true, error: null };
    } catch (error) {
      console.error('Send verification email error:', error);
      return { success: false, error };
    }
  }

  // Check if user is verified
  async isUserVerified() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      
      return { 
        isVerified: user?.email_confirmed_at !== null, 
        user,
        error: null 
      };
    } catch (error) {
      console.error('Check verification error:', error);
      return { isVerified: false, user: null, error };
    }
  }

  // Handle email verification callback
  async handleVerificationCallback(accessToken, refreshToken) {
    try {
      const { data, error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      if (error) throw error;
      return { success: true, data, error: null };
    } catch (error) {
      console.error('Verification callback error:', error);
      return { success: false, data: null, error };
    }
  }
}

export default new EmailVerificationService();




