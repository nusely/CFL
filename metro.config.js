const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Optimize bundle size
config.transformer.minifierConfig = {
  // Remove console.log in production
  drop_console: true,
  // Remove debugger statements
  drop_debugger: true,
  // Remove unused code
  pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.warn'],
};

// Optimize asset handling
config.resolver.assetExts.push(
  // Only include necessary asset extensions
  'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'
);

// Exclude unnecessary files from bundle
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

module.exports = config;
