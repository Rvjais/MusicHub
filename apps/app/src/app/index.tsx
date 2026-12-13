import { Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { BrandLogo } from '@/components/BrandLogo';
import { AppAudioBars } from '@/components/MusicMotion';
import { useShowWale } from '@/context/ShowWaleContext';

export default function IndexGate() {
  const { loading, profile } = useShowWale();

  if (loading) {
    return (
      <View className="flex-1 bg-[#F5F7FA] items-center justify-center p-6">
        <View className="mb-4 shadow-md">
          <BrandLogo size={64} radius={16} />
        </View>
        <Text className="font-display text-2xl font-extrabold text-[#0F172A]">
          Show<Text className="text-[#1B5EFF]">Wale</Text>
        </Text>
        <Text className="text-xs font-medium text-[#64748B] mt-1 mb-5">
          Loading Punjab artist booking studio...
        </Text>
        <AppAudioBars bars={8} height={22} color="#1B5EFF" />
        <ActivityIndicator
          color="#1B5EFF"
          size="small"
          style={{ marginTop: 16 }}
        />
      </View>
    );
  }

  if (profile?.role === 'artist') {
    return <Redirect href="/performer" />;
  }

  if (profile?.role === 'manager') {
    return <Redirect href="/manager" />;
  }

  return <Redirect href="/login" />;
}
