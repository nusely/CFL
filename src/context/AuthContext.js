import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SupabaseService from '../services/SupabaseService';
import UserDataService from '../services/UserDataService';
import FamilyService from '../services/FamilyService';
import SessionSecurityService from '../services/SessionSecurityService';
import { supabase } from '../config/supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [family, setFamily] = useState(null); // User's family info
  const [kickedOutInfo, setKickedOutInfo] = useState(null); // Device info when kicked out

  useEffect(() => {
    // Check for existing session on mount
    checkUser();

    // Listen to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('🔄 Auth state changed:', event, session?.user?.email);
        
        if (session?.user) {
          setUser(session.user);
          setSession(session);
          console.log('✅ User authenticated:', session.user.email);
          
          // Start monitoring session (check if kicked out from another device)
          startSessionMonitor(session.user.id);
        } else {
          setUser(null);
          setSession(null);
          console.log('ℹ️ User signed out');
          
          // Stop monitoring when logged out
          stopSessionMonitor();
        }
        setLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
      stopSessionMonitor();
    };
  }, []);

  // Session monitoring to detect logout from another device
  const sessionMonitorRef = useRef(null);
  
  const startSessionMonitor = (userId) => {
    // Clear any existing monitor
    stopSessionMonitor();
    
    console.log('👁️ Starting session monitor for user:', userId);
    
    // Check every 30 seconds if session still exists
    sessionMonitorRef.current = setInterval(async () => {
      try {
        const deviceId = await SessionSecurityService.getDeviceId();
        
        const { data: sessionExists, error } = await supabase
          .from('user_sessions')
          .select('device_id, device_name')
          .eq('user_id', userId)
          .single();
        
        if (error || !sessionExists) {
          console.log('⚠️ Session no longer exists - user logged in elsewhere');
          stopSessionMonitor();
          await handleSessionKickout({ device_name: 'another device' });
          return;
        }
        
        // Check if it's the same device
        if (sessionExists.device_id !== deviceId) {
          console.log('⚠️ Different device detected - this session was replaced');
          console.log('   Old device:', deviceId);
          console.log('   New device:', sessionExists.device_id, '(', sessionExists.device_name, ')');
          stopSessionMonitor();
          await handleSessionKickout({ device_name: sessionExists.device_name });
        }
      } catch (error) {
        console.error('❌ Error checking session:', error);
      }
    }, 30000); // Check every 30 seconds
  };
  
  const stopSessionMonitor = () => {
    if (sessionMonitorRef.current) {
      clearInterval(sessionMonitorRef.current);
      sessionMonitorRef.current = null;
      console.log('🛑 Session monitor stopped');
    }
  };
  
  const handleSessionKickout = async (deviceInfo = null) => {
    try {
      console.log('🚪 Handling session kickout...');
      
      // Set kickout info for navigation
      setKickedOutInfo({
        deviceName: deviceInfo?.device_name || 'another device',
        timestamp: new Date().toISOString(),
      });
      
      // Clear local state
      setUser(null);
      setSession(null);
      setFamily(null);
      
      // Sign out from Supabase
      await supabase.auth.signOut();
      
      // Clear stored data
      await AsyncStorage.removeItem('user_email');
      await UserDataService.clearAllData();
      
      console.log('✅ Session kickout handled - navigation will be triggered');
    } catch (error) {
      console.error('❌ Error handling session kickout:', error);
    }
  };

  const clearKickedOutInfo = () => {
    setKickedOutInfo(null);
  };

  const checkUser = async () => {
    try {
      setLoading(true);
      
      // First check for existing session in storage
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (session && !sessionError) {
        setUser(session.user);
        setSession(session);
        console.log('✅ Session restored from storage:', session.user.email);
        
        // Load family info
        await loadFamilyInfo(session.user.id);
        
        return;
      }
      
      // If no session, try to get current user
      const { user: currentUser, error } = await SupabaseService.getCurrentUser();
      
      if (currentUser && !error) {
        setUser(currentUser);
        console.log('✅ User already logged in:', currentUser.email);
        
        // Load family info
        await loadFamilyInfo(currentUser.id);
      } else {
        console.log('ℹ️ No user logged in');
        setUser(null);
        setSession(null);
        setFamily(null);
      }
    } catch (error) {
      console.error('❌ Error checking user:', error);
      setUser(null);
      setSession(null);
      setFamily(null);
    } finally {
      setLoading(false);
    }
  };

  const loadFamilyInfo = async (userId) => {
    try {
      const familyResult = await FamilyService.getUserFamily(userId);
      if (familyResult.success && familyResult.data) {
        setFamily(familyResult.data);
        console.log('✅ Family info loaded:', familyResult.data.name);
      } else {
        setFamily(null);
        console.log('ℹ️ User is not part of a family');
      }
    } catch (error) {
      console.error('⚠️ Error loading family info:', error);
      setFamily(null);
    }
  };

  const signUp = async (email, password, firstName, lastName, planType = 'individual', familyName = '') => {
    try {
      setLoading(true);
      
      const { data, error } = await SupabaseService.signUp(email, password, firstName, lastName, planType, familyName);
      
      if (error) {
        throw new Error(error.message || 'Sign up failed');
      }
      
      if (data.user) {
        setUser(data.user);
        console.log('✅ User signed up:', data.user.email);
        
        // If family plan, create family group
        if (planType === 'family') {
          // Wait briefly to ensure user profile is created by database trigger
          console.log('⏳ Waiting for user profile creation...');
          await new Promise(resolve => setTimeout(resolve, 1500));
          
          console.log('📝 Creating family group...');
          const familyResult = await FamilyService.createFamily(
            data.user.id,
            familyName || `${firstName}'s Family`
          );
          
          if (familyResult.success) {
            console.log('✅ Family created:', familyResult.data.name);
            setFamily(familyResult.data);
          } else {
            console.error('❌ Failed to create family:', familyResult.error);
            // Throw error to inform user
            throw new Error(`Family setup failed: ${familyResult.error}. Please contact support or try logging in again.`);
          }
        }
        
        // Store session info
        await AsyncStorage.setItem('user_email', email);
        
        return { success: true, user: data.user };
      }
      
      return { success: false, error: 'Sign up failed' };
    } catch (error) {
      console.error('Sign up error:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email, password) => {
    try {
      setLoading(true);
      
      // First, authenticate the user credentials
      const { data, error } = await SupabaseService.signIn(email, password);
      
      if (error) {
        throw new Error(error.message || 'Sign in failed');
      }
      
      if (data.user) {
        console.log('✅ Credentials valid for:', data.user.email);
        
        // Check if user has an active session on another device
        const { hasActiveSession, sessionInfo } = await SessionSecurityService.checkActiveSession(data.user.id);
        
        if (hasActiveSession) {
          console.log('⚠️ Active session detected on another device');
          
          // Sign out immediately (we'll sign back in after verification)
          await supabase.auth.signOut();
          
          // Send verification code
          const codeResult = await SessionSecurityService.sendVerificationCode(data.user.id, email);
          
          if (!codeResult.success) {
            console.error('❌ Failed to send verification code:', codeResult.error);
            return { 
              success: false, 
              error: 'Failed to send verification code. Please try again.',
            };
          }
          
          // Return special flag to show verification screen
          return {
            success: false,
            requiresVerification: true,
            userId: data.user.id,
            email: email,
            password: password, // Store temporarily for re-auth after verification
            sessionInfo: sessionInfo,
          };
        }
        
        // No active session - proceed with normal login
        console.log('✅ No active session - logging in normally');
        
        // Create new session
        await SessionSecurityService.createSession(data.user.id);
        
        // Load family info
        await loadFamilyInfo(data.user.id);
        
        // Store session info
        await AsyncStorage.setItem('user_email', email);
        
        return { success: true, user: data.user };
      }
      
      return { success: false, error: 'Sign in failed' };
    } catch (error) {
      console.error('Sign in error:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  // Complete sign-in after verification code is validated
  const completeSignInAfterVerification = async (email, password) => {
    try {
      setLoading(true);
      console.log('🔐 Completing sign-in after verification...');
      
      // Re-authenticate the user
      const { data, error } = await SupabaseService.signIn(email, password);
      
      if (error || !data.user) {
        throw new Error(error?.message || 'Failed to complete sign-in');
      }
      
      // Create new session (this will automatically remove old session due to UNIQUE constraint)
      await SessionSecurityService.createSession(data.user.id);
      
      // Load family info
      await loadFamilyInfo(data.user.id);
      
      // Store session info
      await AsyncStorage.setItem('user_email', email);
      
      console.log('✅ Sign-in completed successfully after verification');
      return { success: true, user: data.user };
      
    } catch (error) {
      console.error('❌ Error completing sign-in:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      
      // Delete session from database
      if (user?.id) {
        await SessionSecurityService.deleteSession(user.id);
      }
      
      const { error } = await SupabaseService.signOut();
      
      if (error) {
        throw new Error(error.message || 'Sign out failed');
      }
      
      setUser(null);
      setSession(null);
      setFamily(null); // Clear family info
      
      // Clear stored session info
      await AsyncStorage.removeItem('user_email');
      
      // Clear user-specific downloads
      if (user?.id) {
        const downloadKey = `downloadedAudios_${user.id}`;
        await AsyncStorage.removeItem(downloadKey);
        console.log(`🗑️ Cleared downloads for user: ${user.id}`);
      }
      
      // Clear all user data (but keep local cache for guest mode)
      console.log('🔄 Clearing user data after logout...');
      await UserDataService.clearAllData();
      
      console.log('✅ User signed out');
      
      return { success: true };
    } catch (error) {
      console.error('Sign out error:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const value = {
    user,
    session,
    loading,
    isAuthenticated: !!user,
    family, // Family membership info
    loadFamilyInfo, // Function to reload family info
    signUp,
    signIn,
    signOut,
    checkUser,
    completeSignInAfterVerification, // For completing login after verification
    kickedOutInfo, // Info about being kicked out (for navigation)
    clearKickedOutInfo, // Clear kickout info after handling
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
