import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { useShowWale } from '@/context/ShowWaleContext';

export default function AuthLayout() {
  const { profile, loading } = useShowWale();

  if (!loading && profile?.role === 'manager') {
    return <Redirect href="/manager" />;
  }
  if (!loading && profile?.role === 'artist') {
    return <Redirect href="/performer" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
