import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { GlassPressable } from '@/components/glass';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { ReelsFeed } from '@/components/ReelsFeed';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';
import { mediaKey } from '@/lib/media';

/** One artist's reels and photos, opened from their page, a link or a notification. */
export default function ArtistMediaScreen() {
  const router = useRouter();
  const { artistId, url, comments } = useLocalSearchParams<{
    artistId: string;
    url?: string;
    comments?: string;
  }>();
  const { artists, loading } = useShowWale();
  const artist = artists.find((a) => a.artist_id === artistId);

  if (!artist && loading) return <BrandedLoader />;
  if (!artist || !artist.media_urls?.length) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
          {tr('This is no longer here')}
        </Text>
        <GlassPressable
          onPress={() => router.replace('/')}
          className="mt-4 rounded-full bg-[#E11D48] px-5 py-2.5"
        >
          <Text className="text-xs font-bold text-white">{tr('Return Home')}</Text>
        </GlassPressable>
      </View>
    );
  }
  return (
    <ReelsFeed
      key={`${artistId}-${url ?? ''}`}
      artist={artist}
      initialId={url ? mediaKey({ artistId, url }) : undefined}
      openComments={comments === '1'}
    />
  );
}
