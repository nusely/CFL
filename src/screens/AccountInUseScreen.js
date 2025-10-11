/**
 * AccountInUseScreen
 * 
 * Shown when user is logged out because their account is in use on another device.
 * Promotes Family Plan as a solution for multiple devices.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '../styles/theme';

const AccountInUseScreen = ({ navigation, route }) => {
  const { deviceName } = route.params || {};

  const handleGetFamilyPlan = () => {
    // Navigate to signup with family plan pre-selected
    navigation.navigate('Signup', { planType: 'family' });
  };

  const handleLoginAgain = () => {
    navigation.navigate('Login');
  };

  const handleContinueAsGuest = () => {
    navigation.replace('Main');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ImageBackground
        source={require('../../assets/images/cfl-hymn-image.jpg')}
        style={styles.backgroundImage}
        imageStyle={styles.backgroundImageStyle}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={['#E57373', '#EF5350']}
              style={styles.iconGradient}
            >
              <MaterialIcons name="devices" size={60} color="#FFFFFF" />
            </LinearGradient>
          </View>

          {/* Title */}
          <Text style={styles.title}>Account In Use</Text>
          <Text style={styles.subtitle}>
            Your account was logged in from another device{deviceName ? ` (${deviceName})` : ''}.
          </Text>

          {/* Info Box */}
          <View style={styles.infoBox}>
            <MaterialIcons name="info-outline" size={24} color={theme.colors.primary} />
            <Text style={styles.infoText}>
              Individual accounts work on <Text style={styles.bold}>one device at a time</Text>. If you need multiple people to use the app, upgrade to Family Plan!
            </Text>
          </View>

          {/* Family Plan Promotion */}
          <View style={styles.promotionCard}>
            <LinearGradient
              colors={['#E57373', '#EF5350']}
              style={styles.promotionGradient}
            >
              <View style={styles.promotionHeader}>
                <MaterialIcons name="family-restroom" size={32} color="#FFFFFF" />
                <Text style={styles.promotionBadge}>BEST VALUE</Text>
              </View>
              
              <Text style={styles.promotionTitle}>Upgrade to Family Plan</Text>
              <Text style={styles.promotionPrice}>$8.99/month</Text>

              <View style={styles.benefitsList}>
                <View style={styles.benefitItem}>
                  <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.benefitText}>Up to 6 family members</Text>
                </View>
                <View style={styles.benefitItem}>
                  <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.benefitText}>Each member gets their own account</Text>
                </View>
                <View style={styles.benefitItem}>
                  <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.benefitText}>Everyone stays logged in</Text>
                </View>
                <View style={styles.benefitItem}>
                  <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.benefitText}>All premium features for everyone</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.upgradeButton}
                onPress={handleGetFamilyPlan}
              >
                <Text style={styles.upgradeButtonText}>Get Family Plan</Text>
                <MaterialIcons name="arrow-forward" size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            </LinearGradient>
          </View>

          {/* Comparison */}
          <View style={styles.comparisonBox}>
            <Text style={styles.comparisonTitle}>Individual vs Family</Text>
            
            <View style={styles.comparisonRow}>
              <Text style={styles.comparisonLabel}>Devices:</Text>
              <Text style={styles.comparisonIndividual}>1 at a time</Text>
              <Text style={styles.comparisonFamily}>1 per member</Text>
            </View>
            
            <View style={styles.comparisonRow}>
              <Text style={styles.comparisonLabel}>Members:</Text>
              <Text style={styles.comparisonIndividual}>Just you</Text>
              <Text style={styles.comparisonFamily}>Up to 6 👨‍👩‍👧‍👦</Text>
            </View>
            
            <View style={styles.comparisonRow}>
              <Text style={styles.comparisonLabel}>Price:</Text>
              <Text style={styles.comparisonIndividual}>$1.99/mo</Text>
              <Text style={styles.comparisonFamily}>$8.99/mo ⭐</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLoginAgain}
            >
              <MaterialIcons name="login" size={20} color={theme.colors.white} />
              <Text style={styles.loginButtonText}>Login Again</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.guestButton}
              onPress={handleContinueAsGuest}
            >
              <Text style={styles.guestButtonText}>Continue as Guest</Text>
            </TouchableOpacity>
          </View>

          {/* Footer Note */}
          <Text style={styles.footerNote}>
            💡 Tip: With Family Plan, everyone gets their own login - no more account sharing issues!
          </Text>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  backgroundImage: {
    flex: 1,
  },
  backgroundImageStyle: {
    opacity: 0.1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 40,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconGradient: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.colors.surface,
    padding: 15,
    borderRadius: 12,
    marginBottom: 30,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20,
  },
  bold: {
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  promotionCard: {
    marginBottom: 30,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  promotionGradient: {
    padding: 24,
  },
  promotionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  promotionBadge: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  promotionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  promotionPrice: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  benefitsList: {
    marginBottom: 20,
    gap: 12,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  benefitText: {
    fontSize: 16,
    color: '#FFFFFF',
    flex: 1,
  },
  upgradeButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  upgradeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  comparisonBox: {
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: 12,
    marginBottom: 30,
  },
  comparisonTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  comparisonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    width: 80,
  },
  comparisonIndividual: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  comparisonFamily: {
    flex: 1,
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary,
    textAlign: 'center',
  },
  actionsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  guestButton: {
    backgroundColor: 'transparent',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  guestButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  footerNote: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 20,
  },
});

export default AccountInUseScreen;

