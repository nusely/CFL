import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SupabaseService from '../services/SupabaseService';
import UserDataService from '../services/UserDataService';
import { supabase } from '../config/supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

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
        return;
      }
      
      // If no session, try to get current user
      const { user: currentUser, error } = await SupabaseService.getCurrentUser();
      
      if (currentUser && !error) {
        setUser(currentUser);
        console.log('✅ User already logged in:', currentUser.email);
      } else {
        console.log('ℹ️ No user logged in');
        setUser(null);
        setSession(null);
      }
    } catch (error) {
      console.error('❌ Error checking user:', error);
      setUser(null);
      setSession(null);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email, password, firstName, lastName) => {
    try {
      setLoading(true);
      
      const { data, error } = await SupabaseService.signUp(email, password, firstName, lastName);
      
      if (error) {
        throw new Error(error.message || 'Sign up failed');
      }
      
      if (data.user) {
        setUser(data.user);
        console.log('✅ User signed up:', data.user.email);
        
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
