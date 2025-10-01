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
  // Font sizes
  h1: 32,
  h2: 28,
  h3: 24,
  h4: 20,
  h5: 18,
  h6: 16,
  body: 16,
  bodySmall: 14,
  caption: 12,
  small: 10,
  
  // Font weights
  light: '300',
  regular: '400',
  medium: '500',
  semiBold: '600',
  bold: '700',
  extraBold: '800',
  
  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
    loose: 1.8,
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

// Theme object that can be switched between light and dark
export const createTheme = (isDark = false) => ({
  colors: isDark ? darkColors : colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  dimensions,
  isDark,
});

// Default theme
export const theme = createTheme(false);
export const darkTheme = createTheme(true);
