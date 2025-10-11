import React, { useState, useEffect } from 'react';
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
import EmailVerificationService from '../services/EmailVerificationService';
import FamilyService from '../services/FamilyService';
import { theme } from '../styles/theme';

const SignupScreen = ({ navigation, route }) => {
  const { signUp, loading, signIn } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [planType, setPlanType] = useState('individual'); // 'individual' or 'family'
  const [familyName, setFamilyName] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [hasInvitationCode, setHasInvitationCode] = useState(false); // Checkbox state
  const [isJoiningFamily, setIsJoiningFamily] = useState(false);

  // Check if invitation code was passed via deep link
  useEffect(() => {
    if (route.params?.invitationCode) {
      const code = route.params.invitationCode;
      setInvitationCode(code);
      setHasInvitationCode(true); // Auto-check the box
      console.log('📧 Invitation code pre-filled from deep link:', code);
    }
  }, [route.params]);

  const handleSignup = async () => {
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (planType === 'family' && !familyName.trim()) {
      Alert.alert('Error', 'Please enter a name for your family plan');
      return;
    }

    if (hasInvitationCode && !invitationCode.trim()) {
      Alert.alert('Error', 'Please enter your invitation code');
      return;
    }

    if (hasInvitationCode && !FamilyService.validateInvitationCode(invitationCode)) {
      Alert.alert('Invalid Code', 'The invitation code format is incorrect. It should be CFL-XXXXXX.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    // For joining family, use 'individual' as plan type during signup
    const signupPlanType = hasInvitationCode ? 'individual' : planType;
    const result = await signUp(email, password, firstName, lastName, signupPlanType, familyName);
    
    if (result.success) {
      // If user is joining a family, handle that after signup
      if (hasInvitationCode) {
        setIsJoiningFamily(true);
        
        // Wait a bit for user profile to be created by trigger
        console.log('⏳ Waiting for user profile creation...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Auto-confirm email using invitation code (bypasses email verification)
        console.log('📧 Auto-confirming email with invitation code...');
        try {
          const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'https://admin.cflhymnal.com';
          const confirmResponse = await fetch(`${apiUrl}/api/confirm-email-with-invitation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: result.user.id,
              email: email,
              invitationCode: invitationCode
            })
          });
          
          const confirmData = await confirmResponse.json();
          
          if (!confirmData.success) {
            console.error('❌ Email confirmation failed:', confirmData.error);
            setIsJoiningFamily(false);
            Alert.alert(
              'Account Created',
              `Your account was created, but email confirmation failed: ${confirmData.error}\n\nPlease verify your email and try joining the family from Settings.`,
              [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
            );
            return;
          }
          
          console.log('✅ Email auto-confirmed for invitation signup!');
        } catch (confirmError) {
          console.error('❌ Email confirmation error:', confirmError);
          setIsJoiningFamily(false);
          Alert.alert(
            'Account Created',
            'Your account was created! Please check your email to verify your account before signing in.',
            [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
          );
          return;
        }
        
        // Sign in the user (email is now confirmed, no retry needed)
        console.log('🔐 Signing in user...');
        const signInResult = await signIn(email, password);
        
        if (signInResult.success && signInResult.user) {
          // Now join the family
          const joinResult = await FamilyService.acceptInvitationByCode(
            invitationCode,
            signInResult.user.id,
            email
          );
          
          setIsJoiningFamily(false);
          
          if (joinResult.success) {
            Alert.alert(
              'Success! 🎉',
              'Account created and you\'ve joined the family plan!\n\nYou now have full premium access.',
              [{ 
                text: 'OK', 
                onPress: () => {
                  // Navigation will be handled by AuthContext
                  // User will be logged in and see home screen
                }
              }]
            );
          } else {
            Alert.alert(
              'Account Created',
              `Your account was created, but we couldn't join the family: ${joinResult.error}\n\nYou can try again from Settings → Family Plan.`,
              [{ text: 'OK' }]
            );
          }
        } else {
          setIsJoiningFamily(false);
          Alert.alert(
            'Account Created',
            `Your account was created, but sign-in failed: ${signInResult.error || 'Unknown error'}\n\nPlease try signing in manually.`,
            [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
          );
        }
      } else {
        // Send verification email for individual/family plan creators
        const verificationResult = await EmailVerificationService.sendVerificationEmail(email);
        
        const message = planType === 'family'
          ? `Account created successfully with Family Plan!\n\nYou can invite up to 5 family members after verification.\n\nPlease check your email to verify your account.`
          : 'Account created successfully! Please check your email to verify your account before signing in.';
        
        Alert.alert(
          'Success',
          message,
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
      }
    } else {
      Alert.alert('Signup Failed', result.error || 'Please try again');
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
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
            </TouchableOpacity>
            <MaterialIcons name="person-add" size={64} color={theme.colors.primary} />
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Join CFL Hymnal community</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Plan Type Selection */}
            <View style={styles.planTypeContainer}>
              <Text style={styles.planTypeLabel}>Choose Your Plan</Text>
              <View style={styles.planOptions}>
                {/* Individual Plan */}
                <TouchableOpacity
                  style={[
                    styles.planOption,
                    planType === 'individual' && styles.planOptionSelected
                  ]}
                  onPress={() => setPlanType('individual')}
                >
                  <View style={styles.planHeader}>
                    <MaterialIcons 
                      name="person" 
                      size={32} 
                      color={planType === 'individual' ? '#FFFFFF' : theme.colors.textSecondary} 
                    />
                    <View style={[
                      styles.radioCircle,
                      planType === 'individual' && styles.radioCircleSelected
                    ]}>
                      {planType === 'individual' && <View style={[
                        styles.radioFilled,
                        planType === 'individual' && styles.radioFilledSelected
                      ]} />}
                    </View>
                  </View>
                  <Text style={[
                    styles.planTitle, 
                    planType === 'individual' && styles.planTitleSelected
                  ]}>
                    Individual
                  </Text>
                  <Text style={[
                    styles.planDescription,
                    planType === 'individual' && styles.planDescriptionSelected
                  ]}>
                    Perfect for solo use
                  </Text>
                </TouchableOpacity>

                {/* Family Plan */}
                <TouchableOpacity
                  style={[
                    styles.planOption,
                    planType === 'family' && styles.planOptionSelected
                  ]}
                  onPress={() => setPlanType('family')}
                >
                  <View style={styles.planHeader}>
                    <MaterialIcons 
                      name="people" 
                      size={32} 
                      color={planType === 'family' ? '#FFFFFF' : theme.colors.textSecondary} 
                    />
                    <View style={[
                      styles.radioCircle,
                      planType === 'family' && styles.radioCircleSelected
                    ]}>
                      {planType === 'family' && <View style={[
                        styles.radioFilled,
                        planType === 'family' && styles.radioFilledSelected
                      ]} />}
                    </View>
                  </View>
                  <Text style={[
                    styles.planTitle, 
                    planType === 'family' && styles.planTitleSelected
                  ]}>
                    Family
                  </Text>
                  <Text style={[
                    styles.planDescription,
                    planType === 'family' && styles.planDescriptionSelected
                  ]}>
                    Up to 6 members
                  </Text>
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>POPULAR</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Divider with OR */}
              <View style={styles.orDivider}>
                <View style={styles.dividerLine} />
                <Text style={styles.orText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Join Family Section */}
              <TouchableOpacity
                style={[
                  styles.joinFamilySection,
                  hasInvitationCode && styles.joinFamilySectionActive
                ]}
                onPress={() => setHasInvitationCode(!hasInvitationCode)}
                activeOpacity={0.7}
              >
                <View style={styles.joinFamilyHeader}>
                  <View style={styles.joinFamilyLeft}>
                    <MaterialIcons 
                      name="card-giftcard" 
                      size={24} 
                      color={hasInvitationCode ? '#FFFFFF' : theme.colors.textSecondary} 
                    />
                    <Text style={[
                      styles.joinFamilyTitle,
                      hasInvitationCode && styles.joinFamilyTitleActive
                    ]}>
                      Have an invitation code?
                    </Text>
                  </View>
                  <View style={[
                    styles.checkbox,
                    hasInvitationCode && styles.checkboxChecked
                  ]}>
                    {hasInvitationCode && (
                      <MaterialIcons name="check" size={18} color="#FFFFFF" />
                    )}
                  </View>
                </View>
                <Text style={[
                  styles.joinFamilySubtitle,
                  hasInvitationCode && styles.joinFamilySubtitleActive
                ]}>
                  Join an existing family plan and get premium access
                </Text>
              </TouchableOpacity>
            </View>

            {/* Family Name (only show if Family Plan selected) */}
            {planType === 'family' && (
              <View style={styles.inputContainer}>
                <MaterialIcons name="home" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Family Name (e.g., The Smiths)"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={familyName}
                  onChangeText={setFamilyName}
                  autoCapitalize="words"
                  autoCorrect={false}
                />
              </View>
            )}

            {/* Invitation Code (only show if checkbox is checked) */}
            {hasInvitationCode && (
              <View style={styles.invitationCodeContainer}>
                <View style={styles.invitationCodeHeader}>
                  <MaterialIcons name="confirmation-number" size={20} color={theme.colors.primary} />
                  <Text style={styles.invitationCodeTitle}>Enter Invitation Code</Text>
                </View>
                <View style={styles.inputContainer}>
                  <MaterialIcons name="vpn-key" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, styles.invitationCodeInput]}
                    placeholder="CFL-XXXXXX"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={invitationCode}
                    onChangeText={(text) => setInvitationCode(text.toUpperCase())}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={10}
                  />
                </View>
                <Text style={styles.invitationCodeHint}>
                  📧 Enter the 10-character code from your invitation email
                </Text>
              </View>
            )}

            <View style={styles.inputContainer}>
              <MaterialIcons name="person" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="First Name"
                placeholderTextColor={theme.colors.textSecondary}
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputContainer}>
              <MaterialIcons name="person" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Last Name"
                placeholderTextColor={theme.colors.textSecondary}
                value={lastName}
                onChangeText={setLastName}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>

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
                placeholder="Password (min. 6 characters)"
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

            <View style={styles.inputContainer}>
              <MaterialIcons name="lock" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                placeholderTextColor={theme.colors.textSecondary}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.eyeIcon}
              >
                <MaterialIcons
                  name={showConfirmPassword ? 'visibility' : 'visibility-off'}
                  size={20}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.signupButton}
              onPress={handleSignup}
              disabled={loading || isJoiningFamily}
            >
              {(loading || isJoiningFamily) ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#FFFFFF" />
                  {isJoiningFamily && (
                    <Text style={styles.loadingText}>Joining family...</Text>
                  )}
                </View>
              ) : (
                <Text style={styles.signupButtonText}>
                  {hasInvitationCode ? 'Create Account & Join Family' : 'Create Account'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginLink}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.loginLinkText}>
                Already have an account? <Text style={styles.loginLinkTextBold}>Sign In</Text>
              </Text>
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
  backButton: {
    position: 'absolute',
    top: 0,
    left: 0,
    padding: theme.spacing.sm,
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
  signupButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
    ...theme.shadows.sm,
  },
  signupButtonText: {
    ...theme.typography.styles.button,
    color: theme.colors.white,
  },
  loginLink: {
    marginTop: theme.spacing.lg,
    alignItems: 'center',
  },
  loginLinkText: {
    ...theme.typography.styles.bodyMedium,
    color: theme.colors.textSecondary,
  },
  loginLinkTextBold: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeights.bold,
  },
  planTypeContainer: {
    marginBottom: theme.spacing.lg,
  },
  planTypeLabel: {
    ...theme.typography.styles.subtitle,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  planOptions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  planOption: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    position: 'relative',
  },
  planOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight || '#F0F7FF',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: theme.spacing.sm,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: '#FFFFFF',
  },
  radioFilled: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
  },
  radioFilledSelected: {
    backgroundColor: '#FFFFFF',
  },
  planTitle: {
    ...theme.typography.styles.subtitle,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeights.bold,
    marginBottom: theme.spacing.xs,
  },
  planTitleSelected: {
    color: '#FFFFFF',
  },
  planDescription: {
    ...theme.typography.styles.bodySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  planDescriptionSelected: {
    color: '#F5F5F5', // Off-white/light grey for good contrast
  },
  popularBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.sm,
  },
  popularText: {
    ...theme.typography.styles.caption,
    color: theme.colors.white,
    fontWeight: theme.typography.fontWeights.bold,
    fontSize: 10,
  },
  invitationCodeContainer: {
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.primary + '30', // 30% opacity
  },
  invitationCodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  invitationCodeTitle: {
    ...theme.typography.styles.subtitle,
    color: theme.colors.primary,
    marginLeft: theme.spacing.xs,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  invitationCodeInput: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    letterSpacing: 2,
  },
  invitationCodeHint: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    fontStyle: 'italic',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: theme.colors.white,
    marginLeft: theme.spacing.sm,
    fontSize: theme.typography.fontSizes.md,
  },
  // OR Divider
  orDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: theme.spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  orText: {
    ...theme.typography.styles.caption,
    color: theme.colors.textSecondary,
    marginHorizontal: theme.spacing.md,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  // Join Family Section
  joinFamilySection: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  joinFamilySectionActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight || '#F0F7FF',
  },
  joinFamilyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  joinFamilyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  joinFamilyTitle: {
    fontSize: 16, // Bit bigger
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  joinFamilyTitleActive: {
    color: '#FFFFFF', // White for contrast
  },
  joinFamilySubtitle: {
    fontSize: 14, // Bit bigger
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    lineHeight: 20,
  },
  joinFamilySubtitleActive: {
    color: '#FFFFFF', // White for contrast
  },
  // Checkbox
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  checkboxChecked: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
});

export default SignupScreen;
