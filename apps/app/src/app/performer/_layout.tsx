import { Redirect, Tabs } from 'expo-router';
import {
  Briefcase,
  CalendarDays,
  Clapperboard,
  MessageSquare,
  Home,
  UserCircle,
} from 'lucide-react-native';
import React from 'react';
import { ResponsiveTabBar, TAB_TRANSITION } from '@/components/ResponsiveTabBar';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { ScreenBackground } from '@/components/glass';
import { useShowWale } from '@/context/ShowWaleContext';
import { useAppTheme, useResponsive } from '@/theme/glass';

export default function ArtistTabsLayout() {
  const { loading, profile, unreadMessagesCount, sosAlerts } = useShowWale();
  const { isDesktop } = useResponsive();
  const theme = useAppTheme();

  if (loading) {
    return <BrandedLoader />;
  }

  if (!profile) {
    return <Redirect href="/login?role=artist" />;
  }
  if (profile.role === 'manager') {
    return <Redirect href="/manager" />;
  }

  const openSosCount = sosAlerts.filter((s) => s.status === 'open').length;

  return (
    <Tabs
      tabBar={(props) => <ResponsiveTabBar {...props} isDesktop={isDesktop} />}
      // On web every tab scene stays mounted and stacked, so each one needs its
      // own opaque backdrop or the inactive tabs show through the active one.
      screenLayout={({ children }) => <ScreenBackground>{children}</ScreenBackground>}
      screenOptions={{
        headerShown: false,
        tabBarPosition: isDesktop ? 'left' : 'bottom',
        sceneStyle: { backgroundColor: theme.page },
        // Switching tabs slides the new one in from its side.
        animation: 'shift',
        transitionSpec: TAB_TRANSITION,
        tabBarActiveTintColor: theme.accentText,
        tabBarInactiveTintColor: '#9E9197',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarBadge: openSosCount > 0 ? openSosCount : undefined,
          tabBarIcon: ({ color, size }) => (
            <Home size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="reels"
        options={{
          title: 'Reels',
          tabBarIcon: ({ color, size }) => (
            <Clapperboard size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Bookings',
          tabBarIcon: ({ color, size }) => (
            <CalendarDays size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="portfolio"
        options={{
          title: 'Portfolio',
          tabBarIcon: ({ color, size }) => (
            <Briefcase size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Chat',
          tabBarBadge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
          tabBarIcon: ({ color, size }) => (
            <MessageSquare size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <UserCircle size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
