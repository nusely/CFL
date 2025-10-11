import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Import screens
import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import VerificationCodeScreen from '../screens/VerificationCodeScreen';
import AccountInUseScreen from '../screens/AccountInUseScreen';
import HomeScreen from '../screens/HomeScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import HymnDetailScreen from '../screens/HymnDetailScreen';
import SearchScreen from '../screens/SearchScreen';
import SettingsScreen from '../screens/SettingsScreen';
import LISHymnsScreen from '../screens/LISHymnsScreen';
import TABHymnsScreen from '../screens/TABHymnsScreen';
import HymnBCollectionScreen from '../screens/HymnBCollectionScreen';
import OthersCollectionScreen from '../screens/OthersCollectionScreen';
import SpotifyAudioHymnsScreen from '../screens/SpotifyAudioHymnsScreen';
import OfflineSettingsScreen from '../screens/OfflineSettingsScreen';
import UserProfileScreen from '../screens/UserProfileScreen';
import FamilyManagementScreen from '../screens/FamilyManagementScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import PlaylistDetailScreen from '../screens/PlaylistDetailScreen';

// Import theme
import { theme } from '../styles/theme';
import DeepLinkHandler from '../components/DeepLinkHandler';
import SessionKickoutHandler from '../components/SessionKickoutHandler';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Tab Navigator
const TabNavigator = () => {
  const insets = useSafeAreaInsets();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = 'menu-book';
          } else if (route.name === 'Search') {
            iconName = 'search';
          } else if (route.name === 'Favorites') {
            iconName = 'favorite';
          } else if (route.name === 'Audios') {
            iconName = 'music-note';
          } else if (route.name === 'Settings') {
            iconName = 'settings';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          paddingBottom: Platform.OS === 'android' ? insets.bottom + 8 : 8,
          paddingTop: 8,
          height: Platform.OS === 'android' ? 65 + insets.bottom : 65,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
          textAlign: 'center',
        },
        headerStyle: {
          backgroundColor: theme.colors.primary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: theme.colors.white,
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 18,
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen}
        options={{ 
          title: 'Hymns',
          headerTitle: 'CFL Hymnal'
        }}
      />
      <Tab.Screen 
        name="Search" 
        component={SearchScreen}
        options={{ 
          title: 'Search',
          headerTitle: 'Search Hymns'
        }}
      />
      <Tab.Screen 
        name="Favorites" 
        component={FavoritesScreen}
        options={{ 
          title: 'Favourites',
          headerTitle: 'Favorite Hymns'
        }}
      />
      <Tab.Screen 
        name="Audios" 
        component={SpotifyAudioHymnsScreen}
        options={{ 
          title: 'Audios',
          headerTitle: 'Audio Hymns'
        }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{ 
          title: 'Settings',
          headerTitle: 'Settings'
        }}
      />
    </Tab.Navigator>
  );
};

// Main App Navigator
const AppNavigator = () => {
  return (
    <NavigationContainer>
      <DeepLinkHandler />
      <SessionKickoutHandler />
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.colors.primary,
            elevation: 0,
            shadowOpacity: 0,
          },
          headerTintColor: theme.colors.white,
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 18,
          },
        }}
      >
        <Stack.Screen 
          name="Splash" 
          component={SplashScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Login" 
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Signup" 
          component={SignupScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="VerificationCode" 
          component={VerificationCodeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="AccountInUse" 
          component={AccountInUseScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Main" 
          component={TabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="MainTabs" 
          component={TabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="HymnDetail" 
          component={HymnDetailScreen}
          options={({ route }) => ({
            title: `Hymn ${route.params?.hymn?.number || ''}`,
            headerBackTitle: 'Back',
          })}
        />
        <Stack.Screen 
          name="LISHymns" 
          component={LISHymnsScreen}
          options={{
            title: 'LIS Hymns',
            headerBackTitle: 'Back',
            headerStyle: {
              backgroundColor: '#4CAF50',
              elevation: 0,
              shadowOpacity: 0,
            },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: {
              fontWeight: 'bold',
              fontSize: 18,
              color: '#FFFFFF',
            },
          }}
        />
        <Stack.Screen 
          name="TABHymns" 
          component={TABHymnsScreen}
          options={{
            title: 'TAB Hymns',
            headerBackTitle: 'Back',
            headerStyle: {
              backgroundColor: '#2196F3',
              elevation: 0,
              shadowOpacity: 0,
            },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: {
              fontWeight: 'bold',
              fontSize: 18,
              color: '#FFFFFF',
            },
          }}
        />
        <Stack.Screen 
          name="HymnBCollection" 
          component={HymnBCollectionScreen}
          options={{
            title: 'Hymn B',
            headerBackTitle: 'Back',
            headerStyle: {
              backgroundColor: '#9C27B0',
              elevation: 0,
              shadowOpacity: 0,
            },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: {
              fontWeight: 'bold',
              fontSize: 18,
              color: '#FFFFFF',
            },
          }}
        />
        <Stack.Screen 
          name="OthersCollection" 
          component={OthersCollectionScreen}
          options={{
            title: 'Other Hymns',
            headerBackTitle: 'Back',
            headerStyle: {
              backgroundColor: '#FF9800',
              elevation: 0,
              shadowOpacity: 0,
            },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: {
              fontWeight: 'bold',
              fontSize: 18,
              color: '#FFFFFF',
            },
          }}
        />
        <Stack.Screen 
          name="SpotifyAudioHymns" 
          component={SpotifyAudioHymnsScreen}
          options={{
            title: 'Audio Hymns',
            headerBackTitle: 'Back',
            headerStyle: {
              backgroundColor: '#FF6B6B',
              elevation: 0,
              shadowOpacity: 0,
            },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: {
              fontWeight: 'bold',
              fontSize: 18,
              color: '#FFFFFF',
            },
          }}
        />
        <Stack.Screen 
          name="OfflineSettings" 
          component={OfflineSettingsScreen}
          options={{
            title: 'Offline & Sync',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="UserProfile" 
          component={UserProfileScreen}
          options={{
            title: 'Profile',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen 
          name="FamilyManagement" 
          component={FamilyManagementScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="ResetPassword" 
          component={ResetPasswordScreen}
          options={{
            title: 'Reset Password',
            headerShown: false,
          }}
        />
        {/* Playlist Detail Screen */}
        <Stack.Screen 
          name="PlaylistDetail" 
          component={PlaylistDetailScreen} 
          options={{
            headerShown: false,
          }}
        />

      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
