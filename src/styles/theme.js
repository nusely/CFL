import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

// Colorful theme with vibrant colors
export const colors = {
  // Primary colors - vibrant and warm
  primary: '#FF6B6B',      // Coral red
  primaryLight: '#FF8E8E', // Light coral
  primaryDark: '#E55555',  // Dark coral
  
  // Secondary colors - complementary blues
  secondary: '#4ECDC4',    // Teal
  secondaryLight: '#7EDDD6', // Light teal
  secondaryDark: '#3AB3AC',  // Dark teal
  
  // Accent colors - bright and cheerful
  accent: '#45B7D1',       // Sky blue
  accentLight: '#6BC5D8',  // Light sky blue
  accentDark: '#3A9BC1',   // Dark sky blue
  
  // Success, warning, error
  success: '#96CEB4',       // Mint green
  warning: '#FFEAA7',       // Soft yellow
  error: '#DDA0DD',         // Plum
  
  // Impact categories
  healing: '#96CEB4',       // Mint green - 💊 Songs for Healing
  joy: '#FFEAA7',           // Soft yellow - 🎉 Songs for Joy
  protection: '#45B7D1',    // Sky blue - 🛡️ Songs for Protection
  forgiveness: '#DDA0DD',  // Plum - 🕊️ Songs for Forgiveness
  atonement: '#FF6B6B',     // Coral red - ✝️ Songs for Atonement
  hope: '#4ECDC4',          // Teal - 🌅 Songs in Times of Hope
  trouble: '#7F8C8D',       // Dark gray - 🙏 Songs in Times of Trouble
  
  // Neutral colors
  white: '#FFFFFF',
  black: '#2C3E50',         // Dark blue-gray
  gray: '#95A5A6',          // Medium gray
  lightGray: '#ECF0F1',     // Light gray
  darkGray: '#7F8C8D',      // Dark gray
  
  // Background colors
  background: '#F8F9FA',     // Very light gray
  surface: '#FFFFFF',       // White
  card: '#FFFFFF',          // White
  
  // Text colors
  text: '#2C3E50',          // Dark blue-gray
  textSecondary: '#7F8C8D', // Medium gray
  textLight: '#95A5A6',     // Light gray
  
  // Border colors
  border: '#E1E8ED',        // Light border
  borderDark: '#BDC3C7',    // Dark border
  
  // Gradient colors
  gradientStart: '#FF6B6B', // Coral
  gradientEnd: '#4ECDC4',  // Teal
};

// Dark mode colors
export const darkColors = {
  // Primary colors - adjusted for dark mode
  primary: '#FF8E8E',      // Lighter coral for dark mode
  primaryLight: '#FFB3B3', // Very light coral
  primaryDark: '#FF6B6B',  // Original coral
  
  // Secondary colors
  secondary: '#7EDDD6',    // Light teal
  secondaryLight: '#A8E6E0', // Very light teal
  secondaryDark: '#4ECDC4',  // Original teal
  
  // Accent colors
  accent: '#6BC5D8',       // Light sky blue
  accentLight: '#8DD4E3',  // Very light sky blue
  accentDark: '#45B7D1',   // Original sky blue
  
  // Success, warning, error
  success: '#A8D5BA',      // Light mint green
  warning: '#FFEAA7',      // Same yellow (works in dark mode)
  error: '#E6B3E6',        // Light plum
  
  // Neutral colors
  white: '#FFFFFF',
  black: '#1A1A1A',        // Very dark
  gray: '#B0BEC5',          // Light gray for dark mode
  lightGray: '#37474F',     // Dark gray for dark mode
  darkGray: '#90A4AE',      // Medium gray for dark mode
  
  // Background colors
  background: '#121212',    // Very dark background
  surface: '#1E1E1E',      // Dark surface
  card: '#2C2C2C',          // Dark card
  
  // Text colors
  text: '#FFFFFF',          // White text
  textSecondary: '#B0BEC5', // Light gray text
  textLight: '#90A4AE',     // Medium gray text
  
  // Border colors
  border: '#37474F',        // Dark border
  borderDark: '#546E7A',    // Medium dark border
  
  // Gradient colors
  gradientStart: '#FF8E8E', // Light coral
  gradientEnd: '#7EDDD6',   // Light teal
};

export const typography = {
  // Font sizes with better hierarchy
  display: 36,        // Large display text
  h1: 32,             // Main headings
  h2: 28,             // Section headings
  h3: 24,             // Subsection headings
  h4: 20,             // Card titles
  h5: 18,             // Small headings
  h6: 16,             // Micro headings
  body: 16,           // Regular text
  bodySmall: 14,      // Secondary text
  caption: 12,        // Captions and labels
  small: 10,          // Very small text

  // Font sizes object for convenience
  fontSizes: {
    xs: 10,
    sm: 12,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
  },
  
  // Font weights
  fontWeights: {
    light: '300',
    regular: '400',
    medium: '500',
    semiBold: '600',
    bold: '700',
    extraBold: '800',
  },
  
  // Line heights for better readability
  lineHeight: {
    tight: 1.2,       // For headings
    normal: 1.4,      // For body text
    relaxed: 1.6,     // For hymn lyrics
    loose: 1.8,       // For long text blocks
  },
  
  // Typography styles for common use cases
  styles: {
    display: {
      fontSize: 36,
      fontWeight: '700',
      lineHeight: 43.2,
    },
    heading1: {
      fontSize: 32,
      fontWeight: '700',
      lineHeight: 38.4,
    },
    heading2: {
      fontSize: 28,
      fontWeight: '600',
      lineHeight: 33.6,
    },
    heading3: {
      fontSize: 24,
      fontWeight: '600',
      lineHeight: 28.8,
    },
    heading4: {
      fontSize: 20,
      fontWeight: '500',
      lineHeight: 24,
    },
    headingSmall: {
      fontSize: 18,
      fontWeight: '600',
      lineHeight: 25.2,
    },
    body: {
      fontSize: 16,
      fontWeight: '400',
      lineHeight: 22.4,
    },
    bodyLarge: {
      fontSize: 18,
      fontWeight: '400',
      lineHeight: 25.2,
    },
    bodyMedium: {
      fontSize: 16,
      fontWeight: '400',
      lineHeight: 22.4,
    },
    bodySmall: {
      fontSize: 14,
      fontWeight: '400',
      lineHeight: 19.6,
    },
    caption: {
      fontSize: 12,
      fontWeight: '400',
      lineHeight: 16.8,
    },
    hymnText: {
      fontSize: 16,
      fontWeight: '400',
      lineHeight: 24, // Relaxed for better hymn reading
    },
    hymnTitle: {
      fontSize: 18,
      fontWeight: '600',
      lineHeight: 21.6,
    },
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

export const borderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  full: 9999,
};

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
  },
};

export const dimensions = {
  window: {
    width,
    height,
  },
  isSmallDevice: width < 375,
  isTablet: width >= 768,
};

// Animation utilities
export const animations = {
  // Timing functions
  timing: {
    fast: 200,
    normal: 300,
    slow: 500,
    slower: 800,
  },
  
  // Easing functions
  easing: {
    linear: 'linear',
    ease: 'ease',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
    // React Native specific
    bezier: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
    bezierIn: 'cubic-bezier(0.4, 0.0, 1, 1)',
    bezierOut: 'cubic-bezier(0.0, 0.0, 0.2, 1)',
  },
  
  // Common animation configurations
  configs: {
    fadeIn: {
      duration: 300,
      useNativeDriver: true,
    },
    fadeOut: {
      duration: 200,
      useNativeDriver: true,
    },
    slideIn: {
      duration: 300,
      useNativeDriver: true,
    },
    slideOut: {
      duration: 250,
      useNativeDriver: true,
    },
    scale: {
      duration: 200,
      useNativeDriver: true,
    },
    bounce: {
      duration: 400,
      useNativeDriver: true,
    },
  },
};

// Theme object that can be switched between light and dark
export const createTheme = (isDark = false) => ({
  colors: isDark ? darkColors : colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  dimensions,
  animations,
  isDark,
});

// Default theme
export const theme = createTheme(false);
export const darkTheme = createTheme(true);
