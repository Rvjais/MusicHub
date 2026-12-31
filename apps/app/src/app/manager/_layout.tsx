import { Redirect, Tabs } from 'expo-router';
import {
  CalendarCheck2,
  Clapperboard,
  Compass,
  MessageSquare,
  Radio,
  UserCircle,
} from 'lucide-react-native';
import React from 'react';
import { ResponsiveTabBar, TAB_TRANSITION } from '@/components/ResponsiveTabBar';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { ScreenBackground } from '@/components/glass';
import { useShowWale } from '@/context/ShowWaleContext';
import { palette, useAppTheme, useResponsive } from '@/theme/glass';

export default function ManagerTabsLayout() {
  const { loading, profile, unreadMessagesCount, sosAlerts } = useShowWale();
  const { isDesktop } = useResponsive();
  const theme = useAppTheme();

  if (loading) {
    return <BrandedLoader />;
  }

  if (!profile) {
    return <Redirect href="/login" />;
  }
  if (profile.role === 'artist') {
    return <Redirect href="/performer" />;
  }

  const openSosCount = sosAlerts.filter(
    (s) => s.manager_id === profile.id && s.status === 'open'
  ).length;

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
          title: 'Explore',
          tabBarIcon: ({ color, size }) => <Compass size={size} color={color} />,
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
            <CalendarCheck2 size={size} color={color} />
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
        name="sos"
        options={{
          title: 'SOS',
          tabBarBadge: openSosCount > 0 ? openSosCount : undefined,
          tabBarIcon: ({ color, size }) => (
            <Radio size={size} color={color === theme.accentText ? palette.sos : color} />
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
