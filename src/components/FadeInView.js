import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet } from 'react-native';
import { theme } from '../styles/theme';

const FadeInView = ({ 
  children, 
  duration = 300, 
  delay = 0, 
  style,
  fromDirection = 'bottom' // 'bottom', 'top', 'left', 'right', 'none'
}) => {
  const getInitialSlideValue = (direction) => {
    switch (direction) {
      case 'bottom': return 30;
      case 'top': return -30;
      case 'left': return -30;
      case 'right': return 30;
      default: return 0;
    }
  };

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(getInitialSlideValue(fromDirection))).current;

  useEffect(() => {
    const startAnimation = () => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration,
          delay,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration,
          delay,
          useNativeDriver: true,
        }),
      ]).start();
    };

    startAnimation();
  }, [fadeAnim, slideAnim, duration, delay]);

  const getSlideTransform = (direction) => {
    switch (direction) {
      case 'bottom':
      case 'top':
        return { translateY: slideAnim };
      case 'left':
      case 'right':
        return { translateX: slideAnim };
      default:
        return {};
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        style,
        {
          opacity: fadeAnim,
          transform: [getSlideTransform(fromDirection)],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default FadeInView;
