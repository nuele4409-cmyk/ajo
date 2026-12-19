import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AlertSync } from '@/components/alert-sync';
import { BackupSync } from '@/components/backup-sync';
import { NoticeToast } from '@/components/group-settings';
import { LockGate } from '@/components/lock-gate';
import { StoreProvider } from '@/store/store';
import { AppThemeProvider, useTheme } from '@/theme/theme';

SplashScreen.preventAutoHideAsync();

function Navigator() {
  const { scheme, colors } = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: colors.canvas, card: colors.canvas, text: colors.textPrimary, border: colors.hairline, primary: colors.brand } }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas }, animation: 'slide_from_right', gestureEnabled: true }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="record" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="recorded" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="new-group" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="group-created" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="remind" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="passcode" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="restore" options={{ gestureEnabled: true }} />
        </Stack>
        <NoticeToast />
        <AlertSync />
        <BackupSync />
        <LockGate />
      </View>
    </ThemeProvider>
  );
}

const noSubscribe = () => () => {};
const isClient = () => true;
const isServer = () => false;

export default function RootLayout() {
  // The web page is pre-rendered without the saved data; draw the app only once it runs in the browser.
  const ready = useSyncExternalStore(noSubscribe, isClient, isServer);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppThemeProvider>
          <StoreProvider>
            <Navigator />
          </StoreProvider>
        </AppThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
