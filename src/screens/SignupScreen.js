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
import EmailVerificationService from '../services/EmailVerificationService';
import { theme } from '../styles/theme';

const SignupScreen = ({ navigation }) => {
  const { signUp, loading } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [planType, setPlanType] = useState('individual'); // 'individual' or 'family'
  const [familyName, setFamilyName] = useState('');

  const handleSignup = async () => {
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (planType === 'family' && !familyName.trim()) {
      Alert.alert('Error', 'Please enter a name for your family plan');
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

    const result = await signUp(email, password, firstName, lastName, planType, familyName);
    
    if (result.success) {
      // Send verification email
      const verificationResult = await EmailVerificationService.sendVerificationEmail(email);
      
      const message = planType === 'family'
        ? `Account created successfully with Family Plan!\n\nYou can invite up to 5 family members after verification.\n\nPlease check your email to verify your account.`
        : 'Account created successfully! Please check your email to verify your account before signing in.';
      
      Alert.alert(
        'Success',
        message,
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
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
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.signupButtonText}>Create Account</Text>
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
});

export default SignupScreen;
