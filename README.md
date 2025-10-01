# CFL Hymnal 🎵

A beautiful and modern React Native app for the CFL (Christian Fellowship) community to access and enjoy their favorite hymns.

## Features

### Phase 1 (MVP - Current)
- ✅ **Splash Screen** with beautiful loading animation
- ✅ **Hymn Categories** (LIS & TAB)
- ✅ **Hymn List** with Favorites, Recent, and All Hymns sections
- ✅ **Search Functionality** by number, title, author, or lyrics
- ✅ **Hymn Detail Screen** with full lyrics and metadata
- ✅ **Favorites Management** with persistent storage
- ✅ **Recent Hymns** tracking
- ✅ **Colorful Theme** with vibrant colors
- ✅ **Dark Mode Support** (automatic system detection)
- ✅ **Responsive Design** for different screen sizes

### Phase 2 (Future Enhancements)
- 🔄 **Impact Categorization** (trouble, healing, protection, joy)
- 🔄 **Mood-based Filtering** for different emotional needs
- 🔄 **Font Size Adjustment** for better readability
- 🔄 **Advanced Search** with lyrics content search
- 🔄 **Section Navigation** for quick hymn number jumping

### Phase 3 (Rich Experience)
- 🔄 **Audio Playback** with organ/piano recordings
- 🔄 **Admin Upload** for new hymns via Firebase/Supabase
- 🔄 **Cloud Sync** for favorites and recent hymns
- 🔄 **Offline Mode** with downloaded hymns and audio

### Phase 4 (AI + Advanced Features)
- 🔄 **AI Hymn Recognition** from lyrics or humming
- 🔄 **Projection Mode** for church displays
- 🔄 **Multi-language Support** with translations
- 🔄 **Community Features** for sharing hymn sets

## Project Structure

```
hymn-app/
├── app.json               # Expo configuration
├── package.json           # Dependencies and scripts
├── babel.config.js        # Babel configuration
├── metro.config.js        # Asset configuration
│
├── assets/                # Static assets
│   ├── fonts/             # Custom fonts
│   ├── images/            # App icons and images
│   └── audio/             # Hymn audio files (future)
│
├── src/                   # Source code
│   ├── data/              # Hymn database
│   │   ├── hymns.json     # Hymn data
│   │   └── index.js       # Data helper functions
│   │
│   ├── navigation/        # Navigation setup
│   │   └── AppNavigator.js
│   │
│   ├── screens/          # App screens
│   │   ├── SplashScreen.js
│   │   ├── HomeScreen.js
│   │   ├── HymnDetailScreen.js
│   │   ├── SearchScreen.js
│   │   └── SettingsScreen.js
│   │
│   ├── components/       # Reusable components
│   │   ├── HymnCard.js
│   │   └── SectionHeader.js
│   │
│   ├── context/         # Global state management
│   │   └── HymnContext.js
│   │
│   ├── utils/           # Helper functions
│   │   └── storage.js   # AsyncStorage helpers
│   │
│   └── styles/          # Global styling
│       └── theme.js     # Colors, fonts, spacing
│
└── App.js              # Entry point
```

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Yarn package manager
- Expo CLI
- iOS Simulator (for iOS development)
- Android Studio (for Android development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd hymn-app
   ```

2. **Install dependencies**
   ```bash
   yarn install
   ```

3. **Start the development server**
   ```bash
   yarn start
   ```

4. **Run on specific platforms**
   ```bash
   # iOS
   yarn ios
   
   # Android
   yarn android
   
   # Web
   yarn web
   ```

### Development Commands

```bash
# Start development server
yarn start

# Run on iOS simulator
yarn ios

# Run on Android emulator
yarn android

# Run on web browser
yarn web

# Build for production
yarn build

# Clear cache
yarn clear
```

## Design System

### Colors
The app uses a vibrant, colorful theme with:

- **Primary**: Coral Red (#FF6B6B) - Warm and inviting
- **Secondary**: Teal (#4ECDC4) - Calm and peaceful
- **Accent**: Sky Blue (#45B7D1) - Bright and cheerful
- **Success**: Mint Green (#96CEB4) - Fresh and positive
- **Warning**: Soft Yellow (#FFEAA7) - Attention-grabbing
- **Error**: Plum (#DDA0DD) - Gentle and understanding

### Dark Mode
Automatic dark mode support with adjusted colors for better readability and reduced eye strain.

### Typography
- **Headings**: Bold, clear hierarchy
- **Body Text**: Readable with proper line spacing
- **Hymn Text**: Optimized for singing and reading

## Data Structure

### Hymn Object
```javascript
{
  id: 1,
  number: "1",
  title: "Amazing Grace",
  category: "LIS", // or "TAB"
  verses: [
    {
      number: 1,
      text: "Amazing grace! How sweet the sound..."
    }
  ],
  chorus: {
    text: "Then sings my soul..."
  },
  author: "John Newton",
  composer: "Traditional",
  key: "G Major",
  meter: "8.6.8.6",
  scripture: "Ephesians 2:8",
  themes: ["grace", "salvation", "redemption"],
  mood: "worship",
  impact: "healing"
}
```

## State Management

The app uses React Context for global state management:

- **Hymns**: All hymn data
- **Favorites**: User's favorite hymns
- **Recent**: Recently viewed hymns
- **Settings**: App preferences and theme

## Storage

- **AsyncStorage**: Persistent local storage for favorites, recent hymns, and settings
- **Future**: Cloud sync with Firebase/Supabase

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please contact the development team or create an issue in the repository.

---

Made with ❤️ for the CFL community
