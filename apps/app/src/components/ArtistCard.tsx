import { ArrowUpRight, BadgeCheck, Film, MapPin, Star } from 'lucide-react-native';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { formatINR, type ArtistListing } from '@showwale/shared';
import { dropShadow } from '@/theme/glass';
import { tr } from '@/lib/i18n';

interface ArtistCardProps {
  artist: ArtistListing;
  index?: number;
  onPress: () => void;
}

export function getArtistCoverUri(artist: ArtistListing): string {
  const firstImage = artist.media_urls?.find((m) => m.type === 'image')?.url;
  const firstThumb = artist.media_urls?.find((m) => Boolean(m.thumbnail_url))
    ?.thumbnail_url;
  return (
    firstImage ||
    firstThumb ||
    artist.profile?.avatar_url ||
    'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900'
  );
}

export function ArtistCard({ artist, onPress }: ArtistCardProps) {
  const coverUri = getArtistCoverUri(artist);
  const avatarUri = artist.profile?.avatar_url || coverUri;
  const reelCount = (artist.media_urls || []).filter(
    (m) => m.type === 'video'
  ).length;

  return (
    <Pressable
      onPress={onPress}
      className="bg-white/80 dark:bg-[#241B1F]/80 rounded-3xl overflow-hidden border border-white/60 dark:border-white/10 mb-4 active:opacity-95"
      style={dropShadow({
        shadowColor: '#2D2428',
        shadowOpacity: 0.08,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 9 },
      })}
    >
      {/* Showcase hero image */}
      <View className="relative h-56 bg-[#F5EEF0] dark:bg-white/10">
        <Image
          source={{ uri: coverUri }}
          className="w-full h-full"
          resizeMode="cover"
        />

        <View className="absolute top-3.5 left-3.5 right-3.5 flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            {!artist.is_available && (
              <View className="bg-black/65 px-2.5 py-1 rounded-full">
                <Text className="text-[11px] font-bold text-white">
                  {tr('Not available right now')}
                </Text>
              </View>
            )}
            {artist.is_available && artist.is_sos_available && (
              <View className="bg-[#F04E14] px-2.5 py-1 rounded-full">
                <Text className="text-[11px] font-bold text-white">{tr('SOS Ready')}</Text>
              </View>
            )}
            {reelCount > 0 && (
              <View className="bg-black/65 px-2.5 py-1 rounded-full flex-row items-center gap-1">
                <Film size={11} color="#FFFFFF" />
                <Text className="text-[11px] font-semibold text-white">
                  {reelCount} {reelCount === 1 ? tr('Reel') : tr('Reels')}
                </Text>
              </View>
            )}
          </View>

          <View className="bg-white/95 dark:bg-[#1D1519] px-2.5 py-1 rounded-full flex-row items-center gap-1">
            <Star size={12} color="#FCB404" fill="#FCB404" />
            <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
              {artist.review_count > 0
                ? Number(artist.rating_avg).toFixed(1)
                : tr('New')}
            </Text>
          </View>
        </View>
      </View>

      <View className="p-4">
        <View className="flex-row items-center gap-3">
          <Image
            source={{ uri: avatarUri }}
            className="h-11 w-11 rounded-full bg-[#F5EEF0] dark:bg-white/10 border border-[#ECE3E6] dark:border-white/10"
            style={{ width: 44, height: 44, borderRadius: 22, flexShrink: 0 }}
            resizeMode="cover"
          />
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text
                className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3] tracking-tight"
                numberOfLines={1}
              >
                {artist.stage_name}
              </Text>
              {artist.is_verified && (
                <BadgeCheck size={17} color="#E11D48" fill="#FFF0F3" />
              )}
            </View>

            <View className="flex-row items-center gap-1.5 mt-0.5">
              <Text className="text-xs font-semibold text-[#E11D48] dark:text-[#FF8FA5]">
                {tr(artist.category)}
              </Text>
              <Text className="text-xs text-[#A89BA1] dark:text-[#786C72]">·</Text>
              <MapPin size={11} color="#786C72" />
              <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
                {tr('{0} · {1} yrs exp', tr(artist.profile?.city || artist.cities_covered?.[0]), artist.experience_years)}
              </Text>
            </View>
          </View>
        </View>

        <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] leading-5 mt-3" numberOfLines={2}>
          {artist.bio || tr('Available for live bookings.')}
        </Text>

        {(artist.subcategories?.length ?? 0) > 0 && (
          <Text
            className="text-xs font-semibold text-[#594E54] dark:text-[#DACFD4] mt-2"
            numberOfLines={1}
          >
            {artist.subcategories?.join(' · ')}
          </Text>
        )}

        <View className="flex-row flex-wrap gap-1.5 mt-3">
          {(artist.event_types || []).slice(0, 3).map((ev) => (
            <View
              key={ev}
              className="bg-[#F7F1F3] dark:bg-white/10 px-2.5 py-1 rounded-full"
            >
              <Text className="text-[11px] font-semibold text-[#594E54] dark:text-[#DACFD4]">
                {tr(ev)}
              </Text>
            </View>
          ))}
        </View>

        <View className="flex-row items-center justify-between border-t border-[#EEE5E8] dark:border-white/10 pt-3.5 mt-4">
          <View>
            <Text className="text-[11px] font-medium text-[#786C72] dark:text-[#A89BA1]">
              {tr('Starting from')}
            </Text>
            <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              {formatINR(artist.base_charge)}
            </Text>
          </View>

          <View className="rounded-full bg-[#E11D48] px-4 py-2.5 flex-row items-center gap-1.5">
            <Text className="text-xs font-bold text-white">{tr('View Profile')}</Text>
            <ArrowUpRight size={14} color="#FFFFFF" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}
