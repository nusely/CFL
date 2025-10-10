import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SupabaseService from '../services/SupabaseService';
import UserDataService from '../services/UserDataService';
import FamilyService from '../services/FamilyService';
import { supabase } from '../config/supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [family, setFamily] = useState(null); // User's family info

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
        } else {
          setUser(null);
          setSession(null);
          console.log('ℹ️ User signed out');
        }
        setLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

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
      
      const { data, error } = await SupabaseService.signIn(email, password);
      
      if (error) {
        throw new Error(error.message || 'Sign in failed');
      }
      
      if (data.user) {
        // Auth state listener will handle setting user and session
        console.log('✅ User signed in:', data.user.email);
        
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

  const signOut = async () => {
    try {
      setLoading(true);
      
      const { error } = await SupabaseService.signOut();
      
      if (error) {
        throw new Error(error.message || 'Sign out failed');
      }
      
      setUser(null);
      setSession(null);
      setFamily(null); // Clear family info
      
      // Clear stored session info
      await AsyncStorage.removeItem('user_email');
      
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
