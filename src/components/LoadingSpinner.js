import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '../styles/theme';

const LoadingSpinner = ({ 
  size = 'medium', 
  color = theme.colors.primary, 
  style,
  showIcon = true 
}) => {
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spin.start();

    return () => spin.stop();
  }, [spinValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getSize = () => {
    switch (size) {
      case 'small': return 20;
      case 'medium': return 30;
      case 'large': return 40;
      default: return 30;
    }
  };

  return (
    <View style={[styles.container, style]}>
      {showIcon && (
        <Animated.View style={{ transform: [{ rotate: spin }] }}>
          <MaterialIcons 
            name="refresh" 
            size={getSize()} 
            color={color} 
          />
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
});

export default LoadingSpinner;
