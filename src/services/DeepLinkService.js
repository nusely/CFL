import * as Linking from 'expo-linking';
import { Alert } from 'react-native';
import FamilyService from './FamilyService';
import { supabase } from '../config/supabase';

/**
 * DeepLinkService - Handles deep links
 * 
 * Supported URLs:
 * - cflhymnal://invite/CFL-XXXXXX - Family invitation
 * - cflhymnal://verify/TOKEN - Email verification
 * - cflhymnal://reset/TOKEN - Password reset
 * - https://cflhymnal.com/invite/CFL-XXXXXX - Web to app
 */

class DeepLinkService {
  static listeners = [];

  /**
   * Initialize deep link handling
   * 
   * @param {object} navigation - React Navigation object
   * @param {object} user - Current user (from AuthContext)
   */
  static initialize(navigation, user, loadFamilyInfo) {
    console.log('🔗 Initializing deep link service...');

    // Handle initial URL (app opened from link)
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log('📱 App opened with URL:', url);
        this.handleDeepLink(url, navigation, user, loadFamilyInfo);
      }
    });

    // Handle URLs when app is already open
    const subscription = Linking.addEventListener('url', (event) => {
      console.log('🔗 Deep link received:', event.url);
      this.handleDeepLink(event.url, navigation, user, loadFamilyInfo);
    });

    this.listeners.push(subscription);

    return () => {
      // Cleanup
      this.listeners.forEach((listener) => listener.remove());
      this.listeners = [];
    };
  }

  /**
   * Parse and handle deep link
   */
  static async handleDeepLink(url, navigation, user, loadFamilyInfo) {
    if (!url) return;

    try {
      const parsed = Linking.parse(url);
      const { hostname, path, queryParams } = parsed;

      console.log('🔍 Parsed deep link:', { hostname, path, queryParams });

      // Extract type and value from path
      // Path format: /invite/CFL-XXXXXX or /verify/TOKEN or /reset/TOKEN
      const pathParts = path?.split('/').filter(Boolean) || [];
      const [type, value] = pathParts;

      if (!type) {
        console.warn('⚠️ Invalid deep link format');
        return;
      }

      // Route based on type
      switch (type) {
        case 'invite':
          await this.handleInvitation(value, navigation, user, loadFamilyInfo);
          break;

        case 'verify':
          await this.handleEmailVerification(value, navigation);
          break;

        case 'reset':
          await this.handlePasswordReset(value, navigation);
          break;

        default:
          console.warn('⚠️ Unknown deep link type:', type);
      }
    } catch (error) {
      console.error('❌ Error handling deep link:', error);
      Alert.alert('Error', 'Failed to process link. Please try again.');
    }
  }

  /**
   * Handle family invitation link
   * Format: cflhymnal://invite/CFL-XXXXXX
   */
  static async handleInvitation(invitationCode, navigation, user, loadFamilyInfo) {
    try {
      console.log('👥 Handling family invitation:', invitationCode);

      // Validate code format
      if (!FamilyService.validateInvitationCode(invitationCode)) {
        Alert.alert('Invalid Code', 'The invitation code format is invalid.');
        return;
      }

      // Check if user is logged in
      if (!user) {
        Alert.alert(
          'Sign In Required',
          'Please sign in or create an account to accept this family invitation.',
          [
            {
              text: 'Sign Up',
              onPress: () => navigation.navigate('Signup', { invitationCode }),
            },
            {
              text: 'Sign In',
              onPress: () => navigation.navigate('Login', { invitationCode }),
            },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
        return;
      }

      // Accept invitation
      Alert.alert(
        'Accept Invitation?',
        `Do you want to join this family using code: ${invitationCode}?`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Accept',
            onPress: async () => {
              const result = await FamilyService.acceptInvitationByCode(
                invitationCode,
                user.id,
                user.email
              );

              if (result.success) {
                Alert.alert(
                  'Success! 🎉',
                  'You have joined the family successfully!',
                  [
                    {
                      text: 'View Family',
                      onPress: async () => {
                        await loadFamilyInfo(user.id);
                        navigation.navigate('FamilyManagement');
                      },
                    },
                  ]
                );
              } else {
                Alert.alert('Error', result.error || 'Failed to accept invitation');
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('❌ Error handling invitation:', error);
      Alert.alert('Error', 'Failed to process invitation. Please try again.');
    }
  }

  /**
   * Handle email verification link
   * Format: cflhymnal://verify?token=...&type=signup
   * Or: cflhymnal://verify/TOKEN
   */
  static async handleEmailVerification(token, navigation) {
    try {
      console.log('✉️ Handling email verification...');
      console.log('Token:', token);

      if (!token) {
        Alert.alert('Error', 'Invalid verification link. No token provided.');
        navigation.navigate('Login');
        return;
      }

      // Verify email with Supabase
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: token,
        type: 'email',
      });

      if (error) {
        console.error('Verification error:', error);
        Alert.alert(
          'Verification Failed',
          'This verification link is invalid or has expired. Please request a new one from the login screen.'
        );
        navigation.navigate('Login');
        return;
      }

      console.log('✅ Email verified successfully');
      Alert.alert(
        'Email Verified! ✅',
        'Your email has been successfully verified. You can now sign in.',
        [
          {
            text: 'Sign In',
            onPress: () => navigation.navigate('Login'),
          },
        ]
      );
    } catch (error) {
      console.error('❌ Error verifying email:', error);
      Alert.alert('Error', 'Failed to verify email. Please try again.');
      navigation.navigate('Login');
    }
  }

  /**
   * Handle password reset link
   * Format: cflhymnal://reset?token=...&type=recovery
   * Or: cflhymnal://reset/TOKEN
   */
  static async handlePasswordReset(token, navigation) {
    try {
      console.log('🔐 Handling password reset...');
      console.log('Token:', token);

      if (!token) {
        Alert.alert('Error', 'Invalid password reset link. No token provided.');
        navigation.navigate('Login');
        return;
      }

      // Navigate to password reset screen with token
      navigation.navigate('ResetPassword', { token });
    } catch (error) {
      console.error('❌ Error handling password reset:', error);
      Alert.alert('Error', 'Failed to process password reset link.');
      navigation.navigate('Login');
    }
  }

  /**
   * Create deep link URL
   * 
   * @param {string} type - 'invite', 'verify', 'reset'
   * @param {string} value - Code or token
   * @returns {string} Deep link URL
   */
  static createDeepLink(type, value) {
    return `cflhymnal://${type}/${value}`;
  }

  /**
   * Create web link (for emails)
   * 
   * @param {string} type - 'invite', 'verify', 'reset'
   * @param {string} value - Code or token
   * @returns {string} Web URL
   */
  static createWebLink(type, value) {
    return `https://cflhymnal.com/${type}/${value}`;
  }
}

export default DeepLinkService;

