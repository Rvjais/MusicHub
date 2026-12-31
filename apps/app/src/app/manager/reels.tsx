import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ReelsFeed } from '@/components/ReelsFeed';
import { useTabBarSpace } from '@/theme/glass';

export default function ReelsScreen() {
  const { reelId } = useLocalSearchParams<{ reelId?: string }>();
  return (
    <ReelsFeed key={reelId ?? 'all'} initialId={reelId} bottomSpace={useTabBarSpace()} />
  );
}
