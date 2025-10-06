# 📱 Android Testing Guide for CFL Hymnal

## 🚀 Quick Setup with Expo Go (Easiest Method)

### Step 1: Install Expo Go on Your Android Device
1. **Download Expo Go** from Google Play Store
2. **Install the app** on your Android device
3. **Make sure your device and computer are on the same WiFi network**

### Step 2: Start the Development Server
```bash
npx expo start
```
(This command is already running in the background)

### Step 3: Connect Your Device
1. **Open Expo Go app** on your Android device
2. **Scan the QR code** that appears in your terminal/browser
3. **Or enter the URL manually** if QR scanning doesn't work

### Step 4: Test the App
- The app should load on your device
- Test navigation between screens
- Test hymn display and search
- Test the new HomeScreen layout

## 🔧 Alternative: Full Android Studio Setup

If you want to build a standalone APK, you'll need:

### 1. Install Android Studio
- Download from: https://developer.android.com/studio
- Install with default settings
- Set up Android SDK

### 2. Set Environment Variables
```bash
# Add to your system environment variables:
ANDROID_HOME=C:\Users\Elizabeth Simons\AppData\Local\Android\Sdk
# Add to PATH:
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\tools
%ANDROID_HOME%\tools\bin
```

### 3. Build APK
```bash
npx expo run:android
```

## 📋 Testing Checklist

### ✅ Basic Functionality
- [ ] App launches successfully
- [ ] HomeScreen displays correctly
- [ ] Navigation works (LIS, TAB, Audio, Search)
- [ ] Hymn details display properly
- [ ] Search functionality works
- [ ] Settings screen accessible

### ✅ UI/UX Testing
- [ ] Image background displays correctly
- [ ] Collection cards show proper counts
- [ ] Hymn recommendations load
- [ ] Font sizes work properly
- [ ] Colors and themes display correctly

### ✅ Data Testing
- [ ] LIS hymns display (should show ~164 hymns)
- [ ] TAB hymns display (should show 35 hymns)
- [ ] Search finds hymns correctly
- [ ] Hymn details show proper content

### ✅ Performance Testing
- [ ] App loads quickly
- [ ] Navigation is smooth
- [ ] No crashes or errors
- [ ] Memory usage is reasonable

## 🐛 Common Issues & Solutions

### Issue: "Metro bundler not found"
**Solution**: 
```bash
npx expo start --clear
```

### Issue: "Network request failed"
**Solution**: 
- Check WiFi connection
- Ensure device and computer are on same network
- Try restarting Expo Go app

### Issue: "App won't load"
**Solution**:
```bash
npx expo start --tunnel
```

### Issue: "Hymns not displaying"
**Solution**:
- Check if data files are in correct location
- Verify JSON files are valid
- Clear Metro cache: `npx expo start --clear`

## 📱 Device Testing Tips

1. **Test on different screen sizes** if possible
2. **Test in both portrait and landscape** modes
3. **Test with different font sizes** in device settings
4. **Test with slow network** to check loading states
5. **Test app behavior** when switching between apps

## 🎯 What to Focus On

### Priority 1: Core Functionality
- Hymn browsing and display
- Search functionality
- Navigation between screens

### Priority 2: UI/UX
- Image backgrounds display correctly
- Collection cards work properly
- Hymn recommendations load

### Priority 3: Performance
- App responsiveness
- Loading times
- Memory usage

## 📊 Expected Results

- **LIS Hymns**: ~164 hymns with proper content
- **TAB Hymns**: 35 hymns with Ewe text and GBUGBƆGADZI
- **Audio Hymns**: 0 (as expected, no audio files yet)
- **Search**: Should find hymns by title, number, or content
- **Navigation**: Smooth transitions between screens

## 🚀 Next Steps After Testing

1. **Report any bugs** or issues found
2. **Note performance** on your device
3. **Test user experience** flow
4. **Prepare for AWS audio** integration
5. **Plan for app store** submission

## 📞 Support

If you encounter issues:
1. Check the terminal for error messages
2. Try restarting the Expo server
3. Clear cache and try again
4. Check device network connection

Happy testing! 🎉

