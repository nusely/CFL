import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';

const SubscriptionBadge = ({ status, size = 'medium', showIcon = true }) => {
  const getSubscriptionConfig = (subscriptionStatus) => {
    const configs = {
      guest: {
        text: 'Guest',
        color: '#6B7280',
        bgColor: '#F3F4F6',
        icon: 'person',
        description: 'Limited access - 50 hymns'
      },
      individual: {
        text: 'Individual',
        color: '#059669',
        bgColor: '#D1FAE5',
        icon: 'person',
        description: 'Full access - 600+ hymns'
      },
      family: {
        text: 'Family Manager',
        color: '#7C3AED',
        bgColor: '#EDE9FE',
        icon: 'family-restroom',
        description: 'Full access + manage family'
      },
      family_member: {
        text: 'Family Member',
        color: '#DC2626',
        bgColor: '#FEE2E2',
        icon: 'person-pin',
        description: 'Full access via family plan'
      },
      // Legacy support
      free: {
        text: 'Individual',
        color: '#059669',
        bgColor: '#D1FAE5',
        icon: 'person',
        description: 'Full access - 600+ hymns'
      },
      premium: {
        text: 'Individual',
        color: '#059669',
        bgColor: '#D1FAE5',
        icon: 'person',
        description: 'Full access - 600+ hymns'
      }
    };

    return configs[subscriptionStatus] || configs.individual;
  };

  const config = getSubscriptionConfig(status);
  
  const sizeStyles = {
    small: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
      fontSize: 10,
      iconSize: 12
    },
    medium: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
      fontSize: 12,
      iconSize: 16
    },
    large: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 16,
      fontSize: 14,
      iconSize: 20
    }
  };

  const currentSize = sizeStyles[size];

  return (
    <View style={[
      styles.badge,
      {
        backgroundColor: config.bgColor,
        paddingHorizontal: currentSize.paddingHorizontal,
        paddingVertical: currentSize.paddingVertical,
        borderRadius: currentSize.borderRadius,
      }
    ]}>
      <View style={styles.badgeContent}>
        {showIcon && (
          <MaterialIcons 
            name={config.icon} 
            size={currentSize.iconSize} 
            color={config.color}
            style={styles.icon}
          />
        )}
        <Text style={[
          styles.badgeText,
          {
            color: config.color,
            fontSize: currentSize.fontSize,
          }
        ]}>
          {config.text}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    ...theme.shadows.sm,
  },
  badgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 4,
  },
  badgeText: {
    fontWeight: theme.typography.fontWeights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});

export default SubscriptionBadge;

