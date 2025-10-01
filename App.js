import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { HymnProvider } from './src/context/SimpleHymnContext';
import { AudioProvider } from './src/context/EnhancedAudioContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HymnProvider>
        <AudioProvider>
          <AppNavigator />
          <StatusBar style="auto" />
        </AudioProvider>
      </HymnProvider>
    </GestureHandlerRootView>
  );
}