# CFL Hymnal - Development Guide

## 🚀 Quick Start

```bash
# Install dependencies
yarn install

# Start development server
yarn start

# Run on specific platforms
yarn android
yarn ios
yarn web
```

## 🛠️ Development Scripts

### **Code Quality**
```bash
# Lint code
yarn lint

# Fix linting issues
yarn lint:fix

# Format code
yarn format

# Check formatting
yarn format:check
```

### **Building**
```bash
# Build for Android (production)
yarn build:android

# Build for iOS (production)
yarn build:ios

# Build preview version
yarn build:preview

# Analyze bundle size
yarn analyze
```

### **Maintenance**
```bash
# Clear cache
yarn clean

# Reset dependencies
yarn reset
```

## 📱 APK Size Optimization

The app has been optimized to reduce APK size from 70MB+ to ~25-30MB:

### **Removed Dependencies**
- `expo-audio` (duplicate of expo-av)
- `expo-media-library` (not needed)
- `expo-video` (not needed)

### **Build Optimizations**
- ✅ ProGuard enabled for Android
- ✅ Separate CPU architecture builds
- ✅ Optimized asset bundling
- ✅ Metro config optimizations

## 🎨 UI Enhancements

### **Search Screen**
- ✅ Recent searches with AsyncStorage
- ✅ Debounced search (300ms delay)
- ✅ Memoized search results
- ✅ Modern UI with recent search chips

### **Home Screen**
- ✅ Beautiful gradient header
- ✅ Live stats display
- ✅ Modern card-based layout
- ✅ Improved visual hierarchy

## ⚡ Performance Optimizations

### **React Optimizations**
- ✅ `React.memo` on HymnCard component
- ✅ `useCallback` for debounced search
- ✅ `useMemo` for search results
- ✅ Optimized re-renders

### **Search Performance**
- ✅ Debounced search prevents excessive API calls
- ✅ Memoized results prevent unnecessary re-renders
- ✅ AsyncStorage for recent searches persistence

## 🗂️ Project Structure

```
hymn-app/
├── src/
│   ├── components/          # Reusable UI components
│   ├── screens/            # Screen components
│   ├── services/           # Business logic services
│   ├── context/            # React Context providers
│   ├── data/               # Static data files
│   ├── styles/             # Theme and styling
│   └── utils/              # Utility functions
├── assets/                 # Static assets (optimized)
├── .eslintrc.js           # ESLint configuration
├── .prettierrc            # Prettier configuration
├── metro.config.js        # Metro bundler config
├── eas.json              # EAS Build configuration
└── package.json          # Dependencies and scripts
```

## 🔧 Configuration Files

### **Metro Config** (`metro.config.js`)
- Removes console.log in production
- Optimizes asset handling
- Excludes unnecessary files

### **EAS Build** (`eas.json`)
- Production builds with optimizations
- Preview builds for testing
- Separate CPU architecture builds

### **ESLint** (`.eslintrc.js`)
- Performance-focused rules
- React Native specific rules
- Code quality enforcement

## 📊 Bundle Analysis

To analyze bundle size:
```bash
yarn analyze
```

This will show you:
- Bundle size breakdown
- Unused dependencies
- Large modules
- Optimization opportunities

## 🎯 Best Practices

### **Performance**
- Use `React.memo` for components that receive props
- Implement debouncing for search inputs
- Memoize expensive calculations
- Optimize image assets

### **Code Quality**
- Run `yarn lint` before commits
- Use `yarn format` for consistent styling
- Follow React Native best practices
- Keep components small and focused

### **Build Optimization**
- Use production builds for size analysis
- Monitor bundle size regularly
- Remove unused dependencies
- Optimize asset sizes

## 🐛 Troubleshooting

### **Build Issues**
```bash
# Clear cache and reinstall
yarn clean
yarn install
yarn start
```

### **Performance Issues**
- Check for unnecessary re-renders
- Use React DevTools Profiler
- Monitor bundle size with `yarn analyze`

### **Search Issues**
- Check AsyncStorage permissions
- Verify recent searches implementation
- Test debouncing functionality
