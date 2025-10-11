/**
 * SessionSecurityService
 * 
 * Handles session security and verification code logic:
 * - Checks for active sessions before login
 * - Generates and validates verification codes
 * - Manages device sessions
 */

import { supabase } from '../config/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const DEVICE_ID_KEY = 'cfl_device_id';
const CODE_EXPIRY_MINUTES = 10;

class SessionSecurityService {
  /**
   * Get or create a unique device ID
   */
  static async getDeviceId() {
    try {
      let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
      
      if (!deviceId) {
        // Generate unique device ID
        deviceId = `${Platform.OS}_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
      }
      
      return deviceId;
    } catch (error) {
      console.error('❌ Error getting device ID:', error);
      return `fallback_${Date.now()}`;
    }
  }

  /**
   * Get device information
   */
  static async getDeviceInfo() {
    try {
      return {
        deviceId: await this.getDeviceId(),
        deviceName: Device.deviceName || 'Unknown Device',
        deviceModel: Device.modelName || Device.modelId || 'Unknown Model',
        osVersion: `${Platform.OS} ${Platform.Version}`,
        appVersion: Constants.expoConfig?.version || '1.0.0',
      };
    } catch (error) {
      console.error('❌ Error getting device info:', error);
      return {
        deviceId: await this.getDeviceId(),
        deviceName: 'Unknown',
        deviceModel: 'Unknown',
        osVersion: Platform.OS,
        appVersion: '1.0.0',
      };
    }
  }

  /**
   * Check if user has an active session
   * @param {string} userId - User ID
   * @returns {Promise<{hasActiveSession: boolean, sessionInfo: object|null}>}
   */
  static async checkActiveSession(userId) {
    try {
      console.log('🔍 Checking for active session for user:', userId);

      const { data: sessions, error } = await supabase
        .from('user_sessions')
        .select('*')
        .eq('user_id', userId)
        .gte('last_active', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Active in last 24h
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned - no active session
          console.log('✅ No active session found');
          return { hasActiveSession: false, sessionInfo: null };
        }
        console.error('❌ Error checking session:', error);
        return { hasActiveSession: false, sessionInfo: null };
      }

      const deviceId = await this.getDeviceId();
      
      // Check if it's the same device
      if (sessions.device_id === deviceId) {
        console.log('✅ Same device - no verification needed');
        return { hasActiveSession: false, sessionInfo: sessions };
      }

      console.log('⚠️ Active session found on different device:', sessions.device_name);
      return { hasActiveSession: true, sessionInfo: sessions };

    } catch (error) {
      console.error('❌ Error in checkActiveSession:', error);
      return { hasActiveSession: false, sessionInfo: null };
    }
  }

  /**
   * Generate and send verification code
   * @param {string} userId - User ID
   * @param {string} email - User email
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  static async sendVerificationCode(userId, email) {
    try {
      console.log('📧 Generating verification code for:', email);

      // Generate 6-digit code
      const code = Math.floor(100000 + Math.random() * 900000).toString();

      const deviceInfo = await this.getDeviceInfo();

      // Send to API route - it will store code AND send email (server-side with service role)
      const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'https://admin.cflhymnal.com';
      console.log('🔗 Using API URL:', apiUrl);
      
      const response = await fetch(`${apiUrl}/api/send-verification-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,  // Include userId so API can store it
          email,
          code,
          deviceInfo,
        }),
      });

      console.log('📡 Response status:', response.status);
      console.log('📡 Response headers:', JSON.stringify(Object.fromEntries(response.headers.entries())));

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Error response (status ' + response.status + '):', errorText.substring(0, 500));
        
        try {
          const errorData = JSON.parse(errorText);
          console.error('❌ Error data:', errorData);
          return { success: false, error: errorData.error || 'Failed to send verification email' };
        } catch (parseError) {
          console.error('❌ Could not parse error as JSON, got HTML/text');
          return { success: false, error: 'Server error: ' + response.status };
        }
      }

      const responseText = await response.text();
      console.log('✅ Success response:', responseText);
      
      try {
        const result = JSON.parse(responseText);
        console.log('✅ Verification code sent to:', email);
        return { success: true };
      } catch (parseError) {
        console.error('❌ Could not parse success response as JSON:', responseText.substring(0, 500));
        return { success: false, error: 'Invalid response from server' };
      }

    } catch (error) {
      console.error('❌ Error in sendVerificationCode:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Verify code entered by user
   * @param {string} userId - User ID
   * @param {string} code - Code entered by user
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  static async verifyCode(userId, code) {
    try {
      console.log('🔍 Verifying code for user:', userId);

      // Call API route to verify code (server-side with service role)
      const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'https://admin.cflhymnal.com';
      const response = await fetch(`${apiUrl}/api/verify-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          code,
        }),
      });

      const responseText = await response.text();
      console.log('📡 Verify response status:', response.status);
      console.log('📡 Verify response:', responseText.substring(0, 200));

      if (!response.ok) {
        try {
          const errorData = JSON.parse(responseText);
          console.error('❌ Verification failed:', errorData);
          return { success: false, error: errorData.error || 'Invalid or expired verification code' };
        } catch (parseError) {
          console.error('❌ Could not parse error response');
          return { success: false, error: 'Invalid or expired verification code' };
        }
      }

      try {
        const result = JSON.parse(responseText);
        console.log('✅ Verification code is valid');
        return { success: true };
      } catch (parseError) {
        console.error('❌ Could not parse success response');
        return { success: false, error: 'Verification failed' };
      }

    } catch (error) {
      console.error('❌ Error in verifyCode:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create or update user session
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  static async createSession(userId) {
    try {
      console.log('📝 Creating session for user:', userId);

      const deviceInfo = await this.getDeviceInfo();

      // Delete any existing sessions for this user (enforce one session per user)
      const { error: deleteError } = await supabase
        .from('user_sessions')
        .delete()
        .eq('user_id', userId);

      if (deleteError) {
        console.warn('⚠️ Error deleting old sessions:', deleteError);
      }

      // Create new session
      const { error: insertError } = await supabase
        .from('user_sessions')
        .insert({
          user_id: userId,
          device_id: deviceInfo.deviceId,
          device_name: deviceInfo.deviceName,
          device_model: deviceInfo.deviceModel,
          os_version: deviceInfo.osVersion,
          app_version: deviceInfo.appVersion,
        });

      if (insertError) {
        console.error('❌ Error creating session:', insertError);
        return { success: false, error: insertError.message };
      }

      console.log('✅ Session created successfully');
      return { success: true };

    } catch (error) {
      console.error('❌ Error in createSession:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update session last active timestamp
   * @param {string} userId - User ID
   */
  static async updateSessionActivity(userId) {
    try {
      const deviceId = await this.getDeviceId();

      const { error } = await supabase
        .from('user_sessions')
        .update({ last_active: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('device_id', deviceId);

      if (error) {
        console.warn('⚠️ Error updating session activity:', error);
      }
    } catch (error) {
      console.error('❌ Error in updateSessionActivity:', error);
    }
  }

  /**
   * Delete user session (logout)
   * @param {string} userId - User ID
   */
  static async deleteSession(userId) {
    try {
      console.log('🗑️ Deleting session for user:', userId);

      const { error } = await supabase
        .from('user_sessions')
        .delete()
        .eq('user_id', userId);

      if (error) {
        console.error('❌ Error deleting session:', error);
        return { success: false, error: error.message };
      }

      console.log('✅ Session deleted successfully');
      return { success: true };

    } catch (error) {
      console.error('❌ Error in deleteSession:', error);
      return { success: false, error: error.message };
    }
  }
}

export default SessionSecurityService;

