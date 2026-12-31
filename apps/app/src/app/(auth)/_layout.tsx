import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { ScreenBackground } from '@/components/glass/ScreenBackground';
import { useShowWale } from '@/context/ShowWaleContext';

export default function AuthLayout() {
  const { profile, loading } = useShowWale();

  if (!loading && profile?.role === 'manager') {
    return <Redirect href="/manager" />;
  }
  if (!loading && profile?.role === 'artist') {
    return <Redirect href="/performer" />;
  }

  // Opaque themed backdrop per screen (a nested Stack otherwise paints the
  // navigator's default grey card behind login / register).
  return (
    <Stack
      screenOptions={{ headerShown: false, animation: 'fade' }}
      screenLayout={({ children }) => (
        <ScreenBackground plain animate>
          {children}
        </ScreenBackground>
      )}
    />
  );
}
