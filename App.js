import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { HymnProvider } from './src/context/SimpleHymnContext';
import { AudioProvider } from './src/context/EnhancedAudioContext';
import { OfflineProvider } from './src/context/OfflineContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AuthProvider>
          <OfflineProvider>
            <HymnProvider>
              <AudioProvider>
                <AppNavigator />
                <StatusBar style="dark" backgroundColor="#FFFFFF" translucent={false} />
              </AudioProvider>
            </HymnProvider>
          </OfflineProvider>
        </AuthProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}