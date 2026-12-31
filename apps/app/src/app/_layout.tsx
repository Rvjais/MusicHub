import '../global.css';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CallOverlay } from '@/components/CallOverlay';
import { NotificationBanners } from '@/components/NotificationBanners';
import { NotificationPrompt } from '@/components/NotificationPrompt';
import { UpdateBanner } from '@/components/UpdateBanner';
import { UrgentSosOverlay } from '@/components/UrgentSosOverlay';
import { ScreenBackground } from '@/components/glass';
import { KeyboardProvider } from '@/components/keyboard';
import { CallProvider } from '@/context/CallContext';
import { ShowWaleProvider } from '@/context/ShowWaleContext';
import { useLanguage } from '@/lib/i18n';
import { linkWebManifest } from '@/lib/push';
import { initTheme, useAppTheme } from '@/theme/glass';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  const theme = useAppTheme();
  // Everything below is drawn again when the language changes.
  const language = useLanguage();

  useEffect(() => {
    void initTheme();
    linkWebManifest();
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!language) return null;

  return (
    <KeyboardProvider>
      <SafeAreaProvider>
        <ShowWaleProvider>
          <CallProvider>
            <StatusBar style={theme.isDark ? 'light' : 'dark'} />
            <ScreenBackground plain>
              <Stack
                key={language}
                // Each stack screen paints its own opaque backdrop so the screen
                // underneath can never show through.
                screenLayout={({ children }) => <ScreenBackground>{children}</ScreenBackground>}
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: 'transparent' },
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="reset-password" />
                <Stack.Screen name="email-verification" />
                <Stack.Screen name="manager" />
                <Stack.Screen name="performer" />
                <Stack.Screen name="artist/[id]" />
                <Stack.Screen name="artists" />
                <Stack.Screen name="media/[artistId]" />
                <Stack.Screen name="manager-profile/[id]" />
                <Stack.Screen name="chat/[peerId]" />
                <Stack.Screen name="review-artists" />
              </Stack>
            </ScreenBackground>
            <React.Fragment key={language}>
              <NotificationPrompt />
              <NotificationBanners />
              <UpdateBanner />
              <UrgentSosOverlay />
              <CallOverlay />
            </React.Fragment>
          </CallProvider>
        </ShowWaleProvider>
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}
