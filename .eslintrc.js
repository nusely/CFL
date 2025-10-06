module.exports = {
  extends: [
    'expo',
    '@react-native',
  ],
  rules: {
    // Performance optimizations
    'react-hooks/exhaustive-deps': 'warn',
    'react/no-unused-prop-types': 'error',
    'react/jsx-no-bind': 'warn',
    
    // Code quality
    'no-console': 'warn',
    'no-debugger': 'error',
    'prefer-const': 'error',
    'no-var': 'error',
    
    // React Native specific
    'react-native/no-inline-styles': 'warn',
    'react-native/no-color-literals': 'warn',
  },
  plugins: ['react-hooks'],
  parserOptions: {
    ecmaFeatures: {
      jsx: true,
    },
  },
};
