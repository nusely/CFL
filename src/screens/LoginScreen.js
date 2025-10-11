import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../config/supabase';
import { theme } from '../styles/theme';

const LoginScreen = ({ navigation }) => {
  const { signIn, completeSignInAfterVerification, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Email Required', 'Please enter your email address to reset your password.');
      return;
    }

    Alert.alert(
      'Reset Password',
      `Send password reset link to ${email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            setResetLoading(true);
            try {
              const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: 'cflhymnal://reset',
              });

              if (error) throw error;

              Alert.alert(
                'Check Your Email ✅',
                'We\'ve sent a password reset link to your email. Please check your inbox (and spam folder).'
              );
            } catch (error) {
              console.error('Password reset error:', error);
              Alert.alert('Error', error.message || 'Failed to send reset email. Please try again.');
            } finally {
              setResetLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }

    const result = await signIn(email, password);
    
    if (result.success) {
      // Navigation will be handled automatically by auth state change
      console.log('✅ Login successful, navigating to main app...');
      
      // Add a small delay to ensure auth state is updated
      setTimeout(() => {
        navigation.replace('Main');
      }, 1000);
    } else if (result.requiresVerification) {
      // Active session detected - show verification screen
      console.log('⚠️ Verification required, navigating to verification screen...');
      
      navigation.navigate('VerificationCode', {
        userId: result.userId,
        email: result.email,
        onVerificationSuccess: async () => {
          // Complete the sign-in after successful verification
          const completeResult = await completeSignInAfterVerification(result.email, result.password);
          
          if (completeResult.success) {
            console.log('✅ Sign-in completed after verification');
            navigation.replace('Main');
          } else {
            Alert.alert('Error', 'Failed to complete sign-in. Please try again.');
            navigation.goBack();
          }
        },
      });
    } else {
      Alert.alert('Login Failed', result.error || 'Please check your credentials');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <MaterialIcons name="music-note" size={64} color={theme.colors.primary} />
            <Text style={styles.title}>CFL Hymnal</Text>
            <Text style={styles.subtitle}>Sign in to enjoy great benefits</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <MaterialIcons name="email" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={theme.colors.textSecondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputContainer}>
              <MaterialIcons name="lock" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={theme.colors.textSecondary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <MaterialIcons
                  name={showPassword ? 'visibility' : 'visibility-off'}
                  size={20}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {/* Forgot Password Link */}
            <TouchableOpacity
              style={styles.forgotPasswordLink}
              onPress={handleForgotPassword}
              disabled={resetLoading}
            >
              <Text style={styles.forgotPasswordText}>
                {resetLoading ? 'Sending...' : 'Forgot Password?'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.loginButtonText}>Sign In</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.signupLink}
              onPress={() => navigation.navigate('Signup')}
            >
              <Text style={styles.signupLinkText}>
                Don't have an account? <Text style={styles.signupLinkTextBold}>Sign Up</Text>
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipButton}
              onPress={() => navigation.navigate('MainTabs')}
            >
              <Text style={styles.skipButtonText}>Continue as guest user</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
  },
  title: {
    ...theme.typography.styles.heading1,
    color: theme.colors.text,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  inputIcon: {
    marginRight: theme.spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text,
  },
  eyeIcon: {
    padding: theme.spacing.xs,
  },
  forgotPasswordLink: {
    alignSelf: 'flex-end',
    marginTop: theme.spacing.sm,
    padding: theme.spacing.xs,
  },
  forgotPasswordText: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  loginButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
    ...theme.shadows.sm,
  },
  loginButtonText: {
    ...theme.typography.styles.button,
    color: theme.colors.white,
  },
  signupLink: {
    marginTop: theme.spacing.lg,
    alignItems: 'center',
  },
  signupLinkText: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.textSecondary,
  },
  signupLinkTextBold: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeights.bold,
  },
  skipButton: {
    marginTop: theme.spacing.xl,
    alignItems: 'center',
    padding: theme.spacing.sm,
  },
  skipButtonText: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
    textDecorationLine: 'underline',
  },
});

export default LoginScreen;
