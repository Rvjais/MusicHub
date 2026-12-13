import { Redirect, Tabs } from 'expo-router';
import {
  Briefcase,
  CalendarDays,
  MessageSquare,
  Radio,
  UserCircle,
} from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShowWale } from '@/context/ShowWaleContext';

export default function ArtistTabsLayout() {
  const { loading, profile, unreadMessagesCount, sosAlerts } = useShowWale();
  const insets = useSafeAreaInsets();

  if (loading) {
    return (
      <View className="flex-1 bg-[#F5F7FA] items-center justify-center">
        <ActivityIndicator color="#1B5EFF" size="large" />
      </View>
    );
  }

  if (!profile) {
    return <Redirect href="/login" />;
  }
  if (profile.role === 'manager') {
    return <Redirect href="/manager" />;
  }

  const openSosCount = sosAlerts.filter((s) => s.status === 'open').length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1B5EFF',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5EAF2',
          height: 64 + insets.bottom,
          paddingBottom: Math.max(8, insets.bottom),
          paddingTop: 7,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Radar',
          tabBarBadge: openSosCount > 0 ? openSosCount : undefined,
          tabBarBadgeStyle: { backgroundColor: '#EF4444', color: '#FFFFFF' },
          tabBarIcon: ({ color, size }) => <Radio size={size} color={color} />,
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
          tabBarBadgeStyle: { backgroundColor: '#1B5EFF', color: '#FFFFFF' },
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
